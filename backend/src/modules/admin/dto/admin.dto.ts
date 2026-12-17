import { Type } from 'class-transformer';
import { ArrayMaxSize, ArrayUnique, IsArray, IsBoolean, IsInt, IsOptional, IsString, IsUUID, Max, Min } from 'class-validator';

export class PageDto {
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) page = 1;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(100) pageSize = 25;
}

export class ListUsersDto extends PageDto {
  @IsOptional() @IsUUID() roleId?: string;
}

export class SetUserActiveDto { @Type(() => Object) @IsBoolean() isActive!: boolean; }
export class SetUserRoleDto { @IsUUID() roleId!: string; }

export class SetRolePermissionsDto {
  @IsArray() @ArrayMaxSize(500) @ArrayUnique() @IsString({ each: true }) permissionCodes!: string[];
}
