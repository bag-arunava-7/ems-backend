import { Injectable } from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';

@Injectable()
export class PayrollService {
  constructor(private readonly prisma: PrismaService) {}

  /* ============================================================
     1) CALCULATE PAYROLL
     ============================================================ */
  async calculatePayroll(dto: any) {
    const { companyId, payrollMonth, adminInputs = {} } = dto;

    // employees via employment history
    const employees = await this.prisma.employmentHistory.findMany({
      where: {
        companyId,
        status: "ACTIVE",
      },
      include: {
        employee: true,
      }
    });

    if (employees.length === 0) {
      return {
        statusCode: 200,
        message: "No active employees found for this company",
        data: {
          companyId,
          payrollMonth,
          totalEmployees: 0,
          payrollResults: [],
        }
      };
    }

    // attendance
    const attendance = await this.prisma.attendance.findMany({
      where: {
        companyId,
        month: payrollMonth,
      },
    });

    const attendanceMap: Record<string, number> = {};
    attendance.forEach(a => attendanceMap[a.employeeId] = a.presentCount);

    const results = [];

    for (const row of employees) {
      const emp = row.employee;
      const presentDays = attendanceMap[emp.id] || 0;
      const admin = adminInputs[emp.id] || {};

      let basicPay = 0;

      if (emp.salaryCategory === "CENTRAL" || emp.salaryCategory === "STATE") {
        basicPay = (emp.salaryPerDay || 0) * presentDays;
      } else if (emp.salaryCategory === "SPECIALIZED") {
        basicPay = emp.monthlySalary || 0;
      }

      const bonus = Number(admin.bonus || 0);
      const advanceTaken = Number(admin.advanceTaken || 0);
      const totalDeductions = advanceTaken;
      const netSalary = basicPay + bonus - totalDeductions;

      results.push({
        serialNumber: results.length + 1,
        employeeId: emp.id,
        employeeName: `${emp.firstName} ${emp.lastName}`,
        presentDays,
        salary: {
          basicPay,
          bonus,
          advanceTaken,
          totalDeductions,
          netSalary,
        },
      });
    }

    return {
      statusCode: 200,
      message: "Payroll calculated successfully",
      data: {
        companyId,
        payrollMonth,
        totalEmployees: results.length,
        payrollResults: results,
      }
    };
  }

  /* ============================================================
     2) FINALIZE PAYROLL
     ============================================================ */
  async finalizePayroll(dto: any) {
    const { companyId, payrollMonth, payrollResults } = dto;

    await this.prisma.salaryRecord.deleteMany({
      where: { companyId, month: payrollMonth },
    });

    for (const rec of payrollResults) {
      await this.prisma.salaryRecord.create({
        data: {
          employeeId: rec.employeeId,
          companyId,
          companyName: "",
          month: payrollMonth,
          salaryData: rec.salary,
        }
      });
    }

    return {
      statusCode: 201,
      message: "Payroll finalized successfully",
    };
  }

  /* ============================================================
     3) GET PAYROLL BY MONTH
     ============================================================ */
  async getPayrollByMonth(companyId: string, payrollMonth: string) {
    const records = await this.prisma.salaryRecord.findMany({
      where: { companyId, month: payrollMonth },
      include: { employee: true },
    });

    const norm = (r: any) => {
      if (!r.salaryData) return {};
      if (typeof r.salaryData === "string") {
        try { return JSON.parse(r.salaryData); }
        catch { return {}; }
      }
      return r.salaryData;
    };

    const totalGrossSalary = records.reduce((s, r) => {
      const sd = norm(r);
      return s + (Number(sd.basicPay) || 0);
    }, 0);

    const totalDeductions = records.reduce((s, r) => {
      const sd = norm(r);
      return s + (Number(sd.totalDeductions) || 0);
    }, 0);

    const totalNetSalary = records.reduce((s, r) => {
      const sd = norm(r);
      return s + (Number(sd.netSalary) || 0);
    }, 0);

    return {
      statusCode: 200,
      message: "Payroll records retrieved successfully",
      data: {
        companyId,
        payrollMonth,
        summary: {
          totalEmployees: records.length,
          totalGrossSalary,
          totalDeductions,
          totalNetSalary,
        },
        records,
      }
    };
  }

  /* ============================================================
     4) EMPLOYEE REPORT
     ============================================================ */
  async getEmployeePayrollReport(
    employeeId: string,
    companyId?: string,
    startMonth?: string,
    endMonth?: string,
  ) {
    const records = await this.prisma.salaryRecord.findMany({
      where: {
        employeeId,
        ...(companyId && { companyId }),
        ...(startMonth && endMonth && {
          month: { gte: startMonth, lte: endMonth }
        }),
      },
    });

    return {
      statusCode: 200,
      message: "Employee payroll report retrieved successfully",
      data: records,
    };
  }

  /* ============================================================
     5) PAGINATED REPORT
     ============================================================ */
  async getPayrollReport(query: any) {
    const { companyId, employeeId, startMonth, endMonth, page, limit } = query;

    const records = await this.prisma.salaryRecord.findMany({
      where: {
        ...(companyId && { companyId }),
        ...(employeeId && { employeeId }),
        ...(startMonth && endMonth && {
          month: { gte: startMonth, lte: endMonth }
        }),
      },
      skip: (page - 1) * limit,
      take: limit,
    });

    return {
      statusCode: 200,
      message: "Payroll report retrieved successfully",
      data: records,
    };
  }

  /* ============================================================
     6) PAYROLL STATS  (FIXED: takes 3 arguments)
     ============================================================ */
  async getPayrollStats(companyId: string, startMonth?: string, endMonth?: string) {
    const records = await this.prisma.salaryRecord.findMany({
      where: {
        companyId,
        ...(startMonth && endMonth && {
          month: { gte: startMonth, lte: endMonth }
        }),
      },
    });

    return {
      statusCode: 200,
      message: "Payroll statistics retrieved successfully",
      data: {
        companyId,
        period: {
          startMonth: startMonth || null,
          endMonth: endMonth || null,
        },
        statistics: {
          totalRecords: records.length,
        },
      }
    };
  }
}
