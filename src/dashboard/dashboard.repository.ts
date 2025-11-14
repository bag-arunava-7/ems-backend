import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class DashboardRepository {
  constructor(private prisma: PrismaService) {}

  /* ============================================================
     TOTAL EMPLOYEES (CORRECT WAY)
     ============================================================ */
  async getTotalEmployees(): Promise<number> {
    return this.prisma.employmentHistory.count({
      where: { status: 'ACTIVE' }
    });
  }

  /* ============================================================
     NEW EMPLOYEES THIS MONTH (CORRECT WAY)
     ============================================================ */
  async getNewEmployeesThisMonth(): Promise<number> {
    const today = new Date();
    const month = today.getMonth() + 1;
    const year = today.getFullYear();

    // Convert onboarding string date (DD-MM-YYYY) into comparable YYYY-MM
    const all = await this.prisma.employmentHistory.findMany({
      where: { status: 'ACTIVE' },
      select: { joiningDate: true }
    });

    return all.filter(e => {
      if (!e.joiningDate) return false;

      const [day, mon, yr] = e.joiningDate.split('-').map(n => parseInt(n));

      return yr === year && mon === month;
    }).length;
  }

  /* ============================================================
     TOTAL COMPANIES
     ============================================================ */
  async getTotalCompanies(): Promise<number> {
    return this.prisma.company.count();
  }

  /* ============================================================
     NEW COMPANIES THIS MONTH
     ============================================================ */
  async getNewCompaniesThisMonth(): Promise<number> {
    const today = new Date();
    const first = new Date(today.getFullYear(), today.getMonth(), 1);
    const last = new Date(today.getFullYear(), today.getMonth() + 1, 0);

    return this.prisma.company.count({
      where: {
        createdAt: {
          gte: first,
          lte: last
        }
      }
    });
  }

  /* ============================================================
     UPCOMING BIRTHDAYS
     ============================================================ */
  async getUpcomingBirthdays(daysAhead = 30): Promise<any[]> {
    const today = new Date();
    const end = new Date(today);
    end.setDate(today.getDate() + daysAhead);

    const employees = await this.prisma.employee.findMany({
      select: { id: true, firstName: true, lastName: true, dateOfBirth: true }
    });

    return employees.filter(emp => {
      if (!emp.dateOfBirth) return false;

      let [day, month, year] = emp.dateOfBirth.split('-').map(n => parseInt(n));
      const birthdayThisYear = new Date(today.getFullYear(), month - 1, day);

      return birthdayThisYear >= today && birthdayThisYear <= end;
    });
  }

  /* ============================================================
     UPCOMING WORK ANNIVERSARIES
     ============================================================ */
  async getUpcomingAnniversaries(daysAhead = 30): Promise<any[]> {
    const today = new Date();
    const end = new Date(today);
    end.setDate(today.getDate() + daysAhead);

    const employees = await this.prisma.employmentHistory.findMany({
      where: { status: 'ACTIVE' },
      select: { employeeId: true, joiningDate: true }
    });

    return employees.filter(emp => {
      if (!emp.joiningDate) return false;

      let [day, month, year] = emp.joiningDate.split('-').map(n => parseInt(n));
      const date = new Date(today.getFullYear(), month - 1, day);

      return date >= today && date <= end;
    });
  }

  /* ============================================================
     EMPLOYEES BY DEPARTMENT
     ============================================================ */
  async getEmployeesByDepartment() {
    return this.prisma.employmentHistory.groupBy({
      by: ['departmentName'],
      _count: { departmentName: true },
      where: { status: 'ACTIVE' }
    });
  }

  /* ============================================================
     EMPLOYEES BY DESIGNATION
     ============================================================ */
  async getEmployeesByDesignation() {
    return this.prisma.employmentHistory.groupBy({
      by: ['designationName'],
      _count: { designationName: true },
      where: { status: 'ACTIVE' }
    });
  }

  /* ============================================================
     ACTIVE VS INACTIVE EMPLOYEES
     ============================================================ */
  async getActiveInactiveCountsInEmployees() {
    const active = await this.prisma.employmentHistory.count({ where: { status: 'ACTIVE' } });
    const inactive = await this.prisma.employmentHistory.count({ where: { status: 'INACTIVE' } });

    return { active, inactive };
  }

  /* ============================================================
     ACTIVE VS INACTIVE COMPANIES
     ============================================================ */
  async getActiveInactiveCountsInCompanies() {
    const active = await this.prisma.company.count({ where: { status: 'ACTIVE' } });
    const inactive = await this.prisma.company.count({ where: { status: 'INACTIVE' } });

    return { active, inactive };
  }

  /* ============================================================
     RECENT EMPLOYEES JOINED
     ============================================================ */
  async getRecentJoinees(limit = 5) {
    return this.prisma.employmentHistory.findMany({
      where: { status: 'ACTIVE' },
      orderBy: [
        {
          // Parse DD-MM-YYYY as date ordering
          joiningDate: 'desc' as any
        }
      ],
      take: limit
    });
  }

  /* ============================================================
     RECENT PAYROLLS
     ============================================================ */
  async getRecentPayrolls(limit = 5) {
    return this.prisma.salaryRecord.findMany({
      orderBy: { createdAt: 'desc' },
      take: limit,
      include: { employee: true, company: true }
    });
  }
}
