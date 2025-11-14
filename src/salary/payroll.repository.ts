// src/salary/payroll.repository.ts
import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import { EmployeeSalaryHistory, SalaryRecord } from '@prisma/client';
import { parseISO, endOfMonth, startOfMonth } from 'date-fns';

@Injectable()
export class PayrollRepository {
  private readonly logger = new Logger(PayrollRepository.name);

  constructor(private readonly prisma: PrismaService) {}

  // Salary template for a company
  async getSalaryTemplateByCompany(companyId: string) {
    return this.prisma.salaryTemplate.findFirst({
      where: { companyId },
    });
  }

  // Attendance records for a set of employees for a month (month is string like '2025-11' or any month identifier used)
  async getAttendanceByMonth(employeeIds: string[], companyId: string, month: string) {
    // Your Attendance model has `month` as string. Keep it simple and query equality.
    return this.prisma.attendance.findMany({
      where: {
        employeeId: { in: employeeIds },
        companyId,
        month,
      },
      select: { employeeId: true, presentCount: true },
    });
  }

  /**
   * Find employee salary history rows applicable for the given payroll month.
   *
   * Input `month` expected as 'YYYY-MM' (e.g. '2025-11') or any parseable month string.
   * This function:
   *  - computes the month's start and end dates,
   *  - fetches history rows where effectiveFrom <= monthEnd AND (effectiveTo IS NULL OR effectiveTo >= monthStart)
   *  - picks the latest effectiveFrom per employee (closest to monthEnd)
   *
   * Returns Map<employeeId, EmployeeSalaryHistory>
   */
  async getEmployeeSalaryHistoryForMonthBatch(employeeIds: string[], month: string) {
    // Try to parse month into a date range. If month is already 'YYYY-MM', parse 'YYYY-MM-01'.
    let monthStart: Date;
    let monthEnd: Date;
    try {
      // if month like '2025-11' convert to '2025-11-01'
      const iso = month.length === 7 ? `${month}-01` : month;
      monthStart = startOfMonth(parseISO(iso));
      monthEnd = endOfMonth(parseISO(iso));
    } catch (err) {
      // fallback: use current month
      monthStart = startOfMonth(new Date());
      monthEnd = endOfMonth(new Date());
    }

    // fetch any salary history rows that intersect the month
    const rows: EmployeeSalaryHistory[] = await this.prisma.employeeSalaryHistory.findMany({
      where: {
        employeeId: { in: employeeIds },
        AND: [
          { effectiveFrom: { lte: monthEnd } },
          {
            OR: [
              { effectiveTo: null },
              { effectiveTo: { gte: monthStart } },
            ],
          },
        ],
      },
      orderBy: { effectiveFrom: 'desc' }, // prefer latest effectiveFrom first
    });

    // pick the best row per employee (first one because ordered by effectiveFrom desc)
    const map = new Map<string, EmployeeSalaryHistory>();
    for (const r of rows) {
      if (!map.has(r.employeeId)) {
        map.set(r.employeeId, r);
      }
    }

    return map;
  }

  // Save payroll/salary record -> uses SalaryRecord model from schema
  async saveSalaryRecord(
    employeeId: string,
    companyId: string,
    companyName: string,
    payrollMonth: string,
    salaryData: any,
  ) {
    return this.prisma.salaryRecord.create({
      data: {
        employeeId,
        companyId,
        companyName,
        month: payrollMonth,
        salaryData,
      },
    });
  }

  // Past payrolls (SalaryRecord) with pagination
  async getPastPayrolls(companyId: string, page = 1, limit = 10) {
    const where = { companyId };
    const total = await this.prisma.salaryRecord.count({ where });

    const records = await this.prisma.salaryRecord.findMany({
      where,
      orderBy: { month: 'desc' },
      skip: (page - 1) * limit,
      take: limit,
    });

    return { total, records };
  }

  // Generic payroll records report (supports filtering by companyId, employeeId, startMonth, endMonth)
  async getPayrollRecords(params: any) {
    const { companyId, employeeId, startMonth, endMonth, page = 1, limit = 10, sortBy = 'month', sortOrder = 'desc' } = params;

    const where: any = {};
    if (companyId) where.companyId = companyId;
    if (employeeId) where.employeeId = employeeId;

    // We store month as string (YYYY-MM). If both startMonth & endMonth provided, use string range on `month`
    if (startMonth && endMonth) {
      where.month = { gte: startMonth, lte: endMonth };
    } else if (startMonth) {
      where.month = { gte: startMonth };
    } else if (endMonth) {
      where.month = { lte: endMonth };
    }

    const total = await this.prisma.salaryRecord.count({ where });

    const records = await this.prisma.salaryRecord.findMany({
      where,
      orderBy: { [sortBy || 'month']: sortOrder || 'desc' },
      skip: (page - 1) * limit,
      take: limit,
    });

    return { total, records };
  }

  // Get payroll records for a company for a specific month
  async getCompanyPayrollByMonth(companyId: string, payrollMonth: string) {
    return this.prisma.salaryRecord.findMany({
      where: { companyId, month: payrollMonth },
    });
  }

  // Get employee payroll records (used by service)
  async getEmployeePayrollRecords(employeeId: string, companyId?: string, startMonth?: string, endMonth?: string) {
    const where: any = { employeeId };
    if (companyId) where.companyId = companyId;
    if (startMonth && endMonth) where.month = { gte: startMonth, lte: endMonth };
    else if (startMonth) where.month = { gte: startMonth };
    else if (endMonth) where.month = { lte: endMonth };

    const records = await this.prisma.salaryRecord.findMany({
      where,
      orderBy: { month: 'desc' },
    });

    return records;
  }

  /**
   * Payroll stats aggregator for a company between optional dates.
   * startDate/endDate are Date objects (service constructs them using endOfMonth/start).
   * We return a small stats object; service can expand if needed.
   */
  async getPayrollStats(companyId: string, startDate?: Date, endDate?: Date) {
    const where: any = { companyId };

    if (startDate && endDate) {
      where.createdAt = { gte: startDate, lte: endDate };
    } else if (startDate) {
      where.createdAt = { gte: startDate };
    } else if (endDate) {
      where.createdAt = { lte: endDate };
    }

    // count of records
    const total = await this.prisma.salaryRecord.count({ where });

    // optionally compute simple aggregates by reading salaryData JSON
    // Prisma cannot aggregate inside JSON in SQLite nicely, so return count and leave numeric aggregates to service if needed.
    return { totalRecords: total };
  }
}
