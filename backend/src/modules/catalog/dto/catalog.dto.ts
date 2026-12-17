import { Numeric } from '../../numeric.js';
import {
  ArrayMaxSize,
  ArrayUnique,
  IsArray,
  IsBoolean,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  IsUrl,
  IsUUID,
  Max,
  MaxLength,
  Matches,
  Min,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';

export class CatalogQueryDto {
  @IsOptional()
  @IsUUID()
  categoryId?: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  search?: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  page = 1;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(100)
  pageSize = 20;
}

export class CreateCategoryDto {
  @IsString()
  @Matches(/\S/)
  @MaxLength(120)
  name!: string;

  @IsOptional()
  @Numeric(0)
  @IsInt()
  @Max(2147483647)
  @Min(0)
  displayOrder?: number;

  @IsOptional()
  @Type(() => Object)
  @IsBoolean()
  isActive?: boolean;
}

export class UpdateCategoryDto {
  @IsOptional()
  @IsString()
  @Matches(/\S/)
  @MaxLength(120)
  name?: string;

  @IsOptional()
  @Numeric(0)
  @IsInt()
  @Max(2147483647)
  @Min(0)
  displayOrder?: number;

  @IsOptional()
  @Type(() => Object)
  @IsBoolean()
  isActive?: boolean;
}

export class RecipeInputDto {
  @IsUUID()
  inventoryItemId!: string;

  @Numeric(3)
  @IsNumber({ maxDecimalPlaces: 3 })
  @Min(0.001)
  @Max(999999999.999)
  quantityRequired!: number;
}

export class CreateMenuItemDto {
  @IsUUID()
  categoryId!: string;

  @IsString()
  @Matches(/\S/)
  @MaxLength(160)
  name!: string;

  @IsOptional()
  @IsString()
  @MaxLength(4000)
  description?: string;

  @Numeric(2)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(9999999999.99)
  price!: number;

  @IsOptional()
  @Numeric(2)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(9999999999.99)
  costPrice?: number;

  @IsOptional()
  @IsString()
  @MaxLength(2048)
  imageUrl?: string;

  @IsOptional()
  @Type(() => Object)
  @IsBoolean()
  isRecommendable?: boolean;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(100)
  @ArrayUnique((recipe: RecipeInputDto) => recipe.inventoryItemId)
  @ValidateNested({ each: true })
  @Type(() => RecipeInputDto)
  recipeItems?: RecipeInputDto[];
}

export class UpdateMenuItemDto {
  @IsOptional()
  @IsUUID()
  categoryId?: string;

  @IsOptional()
  @IsString()
  @Matches(/\S/)
  @MaxLength(160)
  name?: string;

  @IsOptional()
  @IsString()
  @MaxLength(4000)
  description?: string;

  @IsOptional()
  @Numeric(2)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(9999999999.99)
  price?: number;

  @IsOptional()
  @Numeric(2)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(9999999999.99)
  costPrice?: number;

  @IsOptional()
  @IsString()
  @MaxLength(2048)
  imageUrl?: string;

  @IsOptional()
  @Type(() => Object)
  @IsBoolean()
  isRecommendable?: boolean;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(100)
  @ArrayUnique((recipe: RecipeInputDto) => recipe.inventoryItemId)
  @ValidateNested({ each: true })
  @Type(() => RecipeInputDto)
  recipeItems?: RecipeInputDto[];
}

export class SetAvailabilityDto {
  @Type(() => Object)
  @IsBoolean()
  isAvailable!: boolean;
}
