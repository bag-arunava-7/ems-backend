import {
  Controller,
  Post,
  Body,
  Get,
  Query,
  HttpCode,
  HttpStatus,
  Delete,
  Param,
  UseInterceptors,
  UploadedFile,
  Res,
  Patch,
} from '@nestjs/common';
import { AttendanceService } from './attendance.service';
import { MarkAttendanceDto } from './dto/mark-attendance.dto';
import {
  ApiConsumes,
  ApiOperation,
  ApiResponse,
  ApiTags,
  ApiParam,
  ApiQuery,
  ApiBody,
} from '@nestjs/swagger';
import { DeleteAttendanceDto } from './dto/delete-attendance.dto';
import { BulkMarkAttendanceDto } from './dto/bulk-mark-attendance.dto';
import { TransformInterceptor } from 'src/common/transform-interceptor';
import { FileInterceptor } from '@nestjs/platform-express';
import { UploadAttendanceSheetDto } from './dto/upload-attendance-sheet.dto';
import { GetAttendanceByCompanyAndMonthDto } from './dto/get-attendance.dto';
import { GetActiveEmployeesDto } from './dto/get-active-employees.dto';
import { Response } from 'express';
import { UpdateAttendanceDto } from './dto/update-attendance.dto';
import { AttendanceSheetResponseDto } from './dto/attendance-sheet-response.dto';
import { AttendanceReportResponseDto } from './dto/attendance-report-response.dto';
import { ListAttendanceQueryDto } from './dto/list-attendance-query.dto';
import { ListAttendanceSheetsDto } from './dto/list-attendance-sheets.dto';
import { AttendanceSheetListResponseDto } from './dto/attendance-sheet-list-response.dto';

@ApiTags('Attendance')
@UseInterceptors(TransformInterceptor)
@Controller('attendance')
export class AttendanceController {
  constructor(private readonly attendanceService: AttendanceService) {}

  @Post('mark')
  @HttpCode(HttpStatus.CREATED)
  async markAttendance(
    @Res() res: Response,
    @Body() markAttendanceDto: MarkAttendanceDto,
  ): Promise<Response> {
    const response = await this.attendanceService.markAttendance(markAttendanceDto);
    return res.status(response.statusCode).json(response);
  }

  @Post('bulk')
  @HttpCode(HttpStatus.CREATED)
  async bulkMarkAttendance(
    @Res() res: Response,
    @Body() bulkMarkAttendanceDto: BulkMarkAttendanceDto,
  ): Promise<Response> {
    const response = await this.attendanceService.bulkMarkAttendance(bulkMarkAttendanceDto);
    return res.status(response.statusCode).json(response);
  }

  @Post('upload')
  @HttpCode(HttpStatus.OK)
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(FileInterceptor('attendanceSheet'))
  async uploadAttendanceSheet(
    @Res() res: Response,
    @Body() uploadAttendanceSheetDto: UploadAttendanceSheetDto,
    @UploadedFile() attendanceSheet?: Express.Multer.File,
  ): Promise<Response> {
    const response = await this.attendanceService.uploadAttendanceSheet(
      uploadAttendanceSheetDto,
      attendanceSheet,
    );
    return res.status(response.statusCode).json(response);
  }

  @Get('active-employees')
  @HttpCode(HttpStatus.OK)
  async getActiveEmployeesForMonth(
    @Res() res: Response,
    @Query() queryParams: GetActiveEmployeesDto,
  ): Promise<Response> {
    const response = await this.attendanceService.getActiveEmployeesForMonth(queryParams);
    return res.status(response.statusCode).json(response);
  }

  @Get('records-by-company-and-month')
  @HttpCode(HttpStatus.OK)
  async getAllAttendanceRecordsByCompanyIdAndMonth(
    @Res() res: Response,
    @Query() queryParams: GetAttendanceByCompanyAndMonthDto,
  ): Promise<Response> {
    const { companyId, month } = queryParams;
    const response =
      await this.attendanceService.getAllAttendanceRecordsByCompanyIdAndMonth(
        companyId,
        month,
      );
    return res.status(response.statusCode).json(response);
  }

  @Get()
  @HttpCode(HttpStatus.OK)
  async getAll(
    @Res() res: Response,
    @Query() query: ListAttendanceQueryDto,
  ): Promise<Response> {
    const response = await this.attendanceService.getByFilters(query);
    return res.status(response.statusCode).json(response);
  }

  @Post('/attendance-sheets')
  @HttpCode(HttpStatus.CREATED)
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(FileInterceptor('file'))
  async uploadOrReplaceAttendanceSheet(
    @Res() res: Response,
    @Body() uploadAttendanceSheetDto: UploadAttendanceSheetDto,
    @UploadedFile() file: Express.Multer.File
  ): Promise<Response> {
    const response = await this.attendanceService.uploadAttendanceSheet(uploadAttendanceSheetDto, file);
    return res.status(response.statusCode).json(response);
  }

  @Get('/attendance-sheets')
  @HttpCode(HttpStatus.OK)
  async getAttendanceSheet(
    @Res() res: Response,
    @Query() query: ListAttendanceSheetsDto,
  ): Promise<Response> {
    const response = await this.attendanceService.listAttendanceSheets(query);
    return res.status(response.statusCode).json(response);
  }

  @Delete('/attendance-sheets/:id')
  @HttpCode(HttpStatus.OK)
  async deleteAttendanceSheetById(
    @Res() res: Response,
    @Param('id') id: string
  ): Promise<Response> {
    const response = await this.attendanceService.deleteAttendanceSheetById(id);
    return res.status(response.statusCode).json(response);
  }

  @Get('/reports')
  @HttpCode(HttpStatus.OK)
  async getAttendanceReport(
    @Res() res: Response,
    @Query('companyId') companyId: string,
    @Query('month') month: string
  ): Promise<Response> {
    const response = await this.attendanceService.getAttendanceReport(companyId, month);
    return res.status(response.statusCode).json(response);
  }

  @Get('/reports/pdf')
  @HttpCode(HttpStatus.OK)
  async getAttendanceReportPdf(
    @Res() res: Response,
    @Query('companyId') companyId: string,
    @Query('month') month: string,
  ): Promise<any> {
    return this.attendanceService.getAttendanceReportPdf(companyId, month, res);
  }

  @Get('employee/:employeeId')
  @HttpCode(HttpStatus.OK)
  async getAttendanceRecordsByEmployeeId(
    @Res() res: Response,
    @Param('employeeId') employeeId: string,
  ): Promise<Response> {
    const response =
      await this.attendanceService.getAttendanceRecordsByEmployeeId(employeeId);
    return res.status(response.statusCode).json(response);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  async deleteAttendanceById(
    @Res() res: Response,
    @Param('id') id: string,
  ): Promise<Response> {
    const response = await this.attendanceService.deleteAttendanceById(id);
    return res.status(response.statusCode).json(response);
  }

  @Delete()
  @HttpCode(HttpStatus.NO_CONTENT)
  async deleteMultipleAttendances(
    @Res() res: Response,
    @Body() deleteAttendanceDto: DeleteAttendanceDto,
  ): Promise<Response> {
    const response = await this.attendanceService.deleteMultipleAttendances(
      deleteAttendanceDto.ids,
    );
    return res.status(response.statusCode).json(response);
  }

  @Patch(':id')
  @HttpCode(HttpStatus.OK)
  async updateAttendance(
    @Res() res: Response,
    @Param('id') id: string,
    @Body() updateAttendanceDto: UpdateAttendanceDto,
  ): Promise<Response> {
    const response = await this.attendanceService.updateAttendance(id, updateAttendanceDto);
    return res.status(response.statusCode).json(response);
  }

  @Get('records-by-company/:companyId')
  @HttpCode(HttpStatus.OK)
  async getAttendanceRecordsByCompanyId(
    @Res() res: Response,
    @Param('companyId') companyId: string,
  ): Promise<Response> {
    const response =
      await this.attendanceService.getAttendanceRecordsByCompanyId(companyId);
    return res.status(response.statusCode).json(response);
  }

  /**
   * 🚀 REQUIRED BY FRONTEND
   * GET /attendance/:companyId
   * Returns list of unique months for that company.
   */
  @Get(':companyId')
  @HttpCode(HttpStatus.OK)
  async getAvailableMonths(
    @Res() res: Response,
    @Param('companyId') companyId: string
  ): Promise<Response> {
    const response =
      await this.attendanceService.getAttendanceRecordsByCompanyId(companyId);

    if (!response || response.statusCode >= 400) {
      return res
        .status(response.statusCode || 500)
        .json(response);
    }

    const records = Array.isArray(response.data) ? response.data : [];

    const monthsSet = new Set<string>();
    for (const rec of records) {
      if (rec?.month) monthsSet.add(rec.month);
    }

    const months = Array.from(monthsSet).sort((a, b) => (a < b ? 1 : -1));

    return res.status(200).json({
      statusCode: 200,
      message: 'Available months fetched successfully',
      data: months,
    });
  }
}
