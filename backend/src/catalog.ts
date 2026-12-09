// FR-02–FR-11, FR-18, FR-20, FR-22, FR-24 | AT-06–AT-16, AT-22, AT-24, AT-26, AT-28, AT-32, AT-33, AT-39, AT-42, AT-50
// UML: Merchant, Category, Item, OptionGroup, CustomOption; UC_Catalog, sequence-catalog.
import {
  BadRequestException, Body, Controller, Delete, ForbiddenException, Get, Injectable,
  NotFoundException, Param, Patch, Post, Put, Query, Req,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { AccountsService, requiredText, SessionRequest } from './accounts';
import { PrismaService } from './database';
import { Amount, amountValue, compareAmounts, exactAmount, readAmount, storeAmount } from './amounts';

type SortDirection = 'asc' | 'desc';
interface MenuQuery { keyword?: string; priceSort?: SortDirection; categoryId?: string }
interface CatalogSearch extends MenuQuery { minimumPrice?: string | number; maximumPrice?: string | number }
interface OptionDetails { optionId?: string; name: string; surcharge: Amount }
interface OptionGroupDetails {
  optionGroupId?: string;
  minimumSelections: number;
  maximumSelections: number;
  options: OptionDetails[];
}
interface ItemImageUpload { mediaType: 'image/jpeg' | 'image/png'; base64Data: string }
interface ItemDetails {
  name: string;
  basePrice: Amount;
  inventoryMode: 'QUANTITY' | 'MANUAL_SOLD_OUT';
  stockQuantity?: number;
  stockQuantityUnchanged?: boolean;
  manuallySoldOut?: boolean;
  image?: ItemImageUpload | null;
  categoryId?: string | null;
  optionGroups: OptionGroupDetails[];
}
interface CategoryDetails { name: string }
const itemRelations = { category: true, optionGroups: { include: { options: true } } } satisfies Prisma.ItemInclude;
type StoredItem = Prisma.ItemGetPayload<{ include: typeof itemRelations }>;

function priceBound(value: string | number, label: string): bigint {
  // Keep the existing safe numeric query forms while reading wide decimals exactly.
  return exactAmount(typeof value === 'string' && !/^\d+$/.test(value) ? Number(value) : value, label);
}

// FR-11, FR-22 | AT-16, AT-26: shared validation against the current catalog snapshot.
export function validateItemOptions(item: Pick<StoredItem, 'optionGroups'>, selectedOptionIds: string[]) {
  if (!Array.isArray(selectedOptionIds) || selectedOptionIds.some((id) => typeof id !== 'string') || new Set(selectedOptionIds).size !== selectedOptionIds.length) {
    throw new BadRequestException('每個選項至多選一次');
  }
  const validIds = new Set(item.optionGroups.flatMap((group) => group.options.map((option) => option.id)));
  if (selectedOptionIds.some((id) => !validIds.has(id))) throw new BadRequestException('選項無效');
  for (const group of item.optionGroups) {
    const count = group.options.filter((option) => selectedOptionIds.includes(option.id)).length;
    if (count < group.minimumSelections || count > group.maximumSelections) throw new BadRequestException('所選選項不符合群組的最少及最多可選數');
  }
}

function nonnegativeInteger(value: unknown, label: string): number {
  if (typeof value !== 'number' || !Number.isSafeInteger(value) || value < 0) {
    throw new BadRequestException(`${label}須為非負整數`);
  }
  return value;
}

function imageData(upload: ItemImageUpload | null | undefined): string | null | undefined {
  if (upload === null || upload === undefined) return upload;
  if (!upload || !['image/jpeg', 'image/png'].includes(upload.mediaType) || typeof upload.base64Data !== 'string') {
    throw new BadRequestException('圖片須為 JPEG 或 PNG');
  }
  const data = Buffer.from(upload.base64Data, 'base64');
  if (data.length > 5 * 1024 * 1024) throw new BadRequestException('圖片不得超過 5 MB');
  if (data.length === 0 || data.toString('base64') !== upload.base64Data) {
    throw new BadRequestException('圖片資料無效');
  }
  const isPng = data.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
  const isJpeg = data[0] === 255 && data[1] === 216 && data[2] === 255;
  if ((upload.mediaType === 'image/png' && !isPng) || (upload.mediaType === 'image/jpeg' && !isJpeg)) {
    throw new BadRequestException('圖片內容須符合 JPEG 或 PNG 格式');
  }
  return `data:${upload.mediaType};base64,${upload.base64Data}`;
}

function itemView(item: StoredItem) {
  const { basePriceExact, ...details } = item;
  return {
    ...details,
    basePrice: readAmount(item.basePrice, basePriceExact),
    itemId: item.id,
    categoryId: item.categoryId,
    category: item.category?.name ?? null,
    sellable: item.listed && (item.inventoryMode === 'QUANTITY' ? (item.stockQuantity ?? 0) > 0 : item.manuallySoldOut === false),
    optionGroups: item.optionGroups.map((group) => ({
      ...group, optionGroupId: group.id,
      options: group.options.map(({ surchargeExact, ...option }) => ({ ...option, surcharge: readAmount(option.surcharge, surchargeExact), optionId: option.id })),
    })),
  };
}

function compareNames(left: string, right: string): number {
  const leftPoints = Array.from(left, character => character.codePointAt(0)!);
  const rightPoints = Array.from(right, character => character.codePointAt(0)!);
  for (let index = 0; index < Math.min(leftPoints.length, rightPoints.length); index++) {
    if (leftPoints[index] !== rightPoints[index]) return leftPoints[index] - rightPoints[index];
  }
  return leftPoints.length - rightPoints.length;
}

function keywordMatches(name: string, keyword: string) {
  return name.replace(/[A-Z]/g, character => character.toLowerCase()).includes(keyword);
}

function normalizedKeyword(keyword = '') {
  return keyword.trim().replace(/[A-Z]/g, character => character.toLowerCase());
}

function sortItems(items: StoredItem[], direction?: SortDirection) {
  return items.sort((left, right) => {
    if (direction === 'asc' || direction === 'desc') {
      return compareAmounts(readAmount(left.basePrice, left.basePriceExact), readAmount(right.basePrice, right.basePriceExact)) * (direction === 'desc' ? -1 : 1);
    }
    if (!left.category && right.category) return 1;
    if (left.category && !right.category) return -1;
    return compareNames(left.category?.name ?? '', right.category?.name ?? '') || compareNames(left.name, right.name);
  });
}

@Injectable()
export class CatalogService {
  constructor(private readonly prisma: PrismaService) {}

  async findMerchants(nameSort?: SortDirection) {
    const merchants = await this.prisma.merchant.findMany({ where: { active: true }, include: { items: { where: { listed: true }, select: { id: true } } } });
    return merchants.map((merchant) => ({ merchantId: merchant.id, name: merchant.name, hasListedItems: merchant.items.length > 0 }))
      .sort((left, right) => Number(right.hasListedItems) - Number(left.hasListedItems)
        || compareNames(left.name, right.name) * (nameSort === 'desc' ? -1 : 1));
  }

  async findMenu(merchantId: string, query: MenuQuery) {
    const merchant = await this.prisma.merchant.findUnique({ where: { id: merchantId } });
    if (!merchant?.active) return [];
    const keyword = normalizedKeyword(query.keyword);
    const items = await this.prisma.item.findMany({ where: { merchantId, listed: true }, include: itemRelations });
    return sortItems(items.filter(item => (!query.categoryId || item.categoryId === query.categoryId
      || (query.categoryId === 'uncategorized' && item.categoryId === null))
      && (keywordMatches(merchant.name, keyword) || keywordMatches(item.name, keyword))), query.priceSort)
      .map(item => ({ ...itemView(item), merchantName: merchant.name,
        fixedDiscount: merchant.fixedDiscount === null ? null : readAmount(merchant.fixedDiscount, merchant.fixedDiscountExact) }));
  }

  async search(query: CatalogSearch) {
    const keyword = normalizedKeyword(query.keyword);
    const merchants = await this.findMerchants();
    const minimum = priceBound(query.minimumPrice === undefined || query.minimumPrice === '' ? 0 : query.minimumPrice, '金額下限');
    const maximum = query.maximumPrice === undefined || query.maximumPrice === '' ? null : priceBound(query.maximumPrice, '金額上限');
    if (maximum !== null && minimum > maximum) throw new BadRequestException('金額下限不可大於上限');
    const names = new Map(merchants.map(merchant => [merchant.merchantId, merchant.name]));
    const items = await this.prisma.item.findMany({ where: { listed: true, merchant: { active: true } }, include: itemRelations });
    return {
      merchants: merchants.filter(merchant => keywordMatches(merchant.name, keyword)),
      items: sortItems(items.filter(item => {
        const price = exactAmount(readAmount(item.basePrice, item.basePriceExact));
        return price >= minimum && (maximum === null || price <= maximum)
          && (keywordMatches(item.name, keyword) || keywordMatches(names.get(item.merchantId) ?? '', keyword));
      }), query.priceSort)
        .map(item => ({ ...itemView(item), merchantName: names.get(item.merchantId) })),
    };
  }

  async findOwnCatalog(merchantId: string) {
    const merchant = await this.prisma.merchant.findUnique({
      where: { id: merchantId },
      include: { items: { include: itemRelations }, categories: true },
    });
    if (!merchant) throw new NotFoundException('商家不存在');
    return {
      merchantId, name: merchant.name, active: merchant.active,
      fixedDiscount: merchant.fixedDiscount === null ? null : readAmount(merchant.fixedDiscount, merchant.fixedDiscountExact),
      categories: merchant.categories.map((category) => ({ ...category, categoryId: category.id })),
      items: merchant.items.map(itemView),
    };
  }

  private async activeMerchant(transaction: Prisma.TransactionClient, merchantId: string) {
    const merchant = await transaction.merchant.findUnique({ where: { id: merchantId } });
    if (!merchant?.active) throw new ForbiddenException('停用商家的菜單僅供查看');
    return merchant;
  }

  private async ownItem(transaction: Prisma.TransactionClient, merchantId: string, itemId: string) {
    const item = await transaction.item.findUnique({ where: { id: itemId }, include: itemRelations });
    if (!item || item.merchantId !== merchantId) throw new ForbiddenException('僅能管理自家品項');
    return item;
  }

  private validateItem(details: ItemDetails) {
    const name = requiredText(details.name, '品項名稱');
    if (Array.from(name).length > 50) throw new BadRequestException('品項名稱限 1 至 50 字');
    exactAmount(details.basePrice, '基礎單價');
    if (details.inventoryMode === 'QUANTITY') nonnegativeInteger(details.stockQuantity, '庫存');
    else if (details.inventoryMode === 'MANUAL_SOLD_OUT') {
      if (typeof details.manuallySoldOut !== 'boolean') throw new BadRequestException('請明確選擇可售或售完');
    } else throw new BadRequestException('請選擇庫存模式');
    if (details.categoryId !== undefined && details.categoryId !== null && typeof details.categoryId !== 'string') {
      throw new BadRequestException('品項至多指定一個分類');
    }
    if (!Array.isArray(details.optionGroups)) throw new BadRequestException('選項群組資料無效');
    for (const group of details.optionGroups) {
      nonnegativeInteger(group.minimumSelections, '最少可選數');
      nonnegativeInteger(group.maximumSelections, '最多可選數');
      if (!Array.isArray(group.options) || group.minimumSelections > group.maximumSelections || group.maximumSelections > group.options.length) {
        throw new BadRequestException('選項群組的選擇限制無效');
      }
      for (const option of group.options) {
        requiredText(option.name, '選項名稱');
        exactAmount(option.surcharge, '選項加價');
      }
    }
  }

  async saveItem(merchantId: string, details: ItemDetails, itemId?: string) {
    this.validateItem(details);
    const image = imageData(details.image);
    return this.prisma.$transaction(async (transaction) => {
      await this.activeMerchant(transaction, merchantId);
      const existing = itemId ? await this.ownItem(transaction, merchantId, itemId) : null;
      if (details.categoryId) {
        const category = await transaction.category.findUnique({ where: { id: details.categoryId } });
        if (category?.merchantId !== merchantId) throw new ForbiddenException('僅能使用自家分類');
      }
      const groupIds = new Set<string>();
      const optionIds = new Set<string>();
      for (const group of details.optionGroups) {
        if (group.optionGroupId) {
          if (groupIds.has(group.optionGroupId) || !existing?.optionGroups.some((value) => value.id === group.optionGroupId)) {
            throw new ForbiddenException('選項群組不屬於此品項或重複');
          }
          groupIds.add(group.optionGroupId);
        }
        for (const option of group.options) {
          if (option.optionId) {
            const oldGroup = existing?.optionGroups.find((value) => value.id === group.optionGroupId);
            if (optionIds.has(option.optionId) || !oldGroup?.options.some((value) => value.id === option.optionId)) {
              throw new ForbiddenException('選項不屬於此群組或重複');
            }
            optionIds.add(option.optionId);
          }
        }
      }
      const price = storeAmount(details.basePrice);
      const data = {
        name: details.name, basePrice: price.legacy, basePriceExact: price.exact, categoryId: details.categoryId ?? null, image,
        inventoryMode: details.inventoryMode,
        stockQuantity: details.inventoryMode === 'QUANTITY'
          ? existing?.inventoryMode === 'QUANTITY' && details.stockQuantityUnchanged === true ? undefined : details.stockQuantity
          : null,
        manuallySoldOut: details.inventoryMode === 'MANUAL_SOLD_OUT' ? details.manuallySoldOut : null,
      };
      const item = existing
        ? await transaction.item.update({ where: { id: existing.id }, data })
        : await transaction.item.create({ data: { ...data, merchantId, listed: true } });
      await transaction.optionGroup.deleteMany({ where: { itemId: item.id, id: { notIn: [...groupIds] } } });
      for (const group of details.optionGroups) {
        const groupData = { minimumSelections: group.minimumSelections, maximumSelections: group.maximumSelections };
        const savedGroup = group.optionGroupId
          ? await transaction.optionGroup.update({ where: { id: group.optionGroupId }, data: groupData })
          : await transaction.optionGroup.create({ data: { ...groupData, itemId: item.id } });
        await transaction.customOption.deleteMany({ where: { optionGroupId: savedGroup.id, id: { notIn: group.options.flatMap((option) => option.optionId ? [option.optionId] : []) } } });
        for (const option of group.options) {
          const surcharge = storeAmount(option.surcharge);
          const optionData = { name: option.name, surcharge: surcharge.legacy, surchargeExact: surcharge.exact };
          if (option.optionId) await transaction.customOption.update({ where: { id: option.optionId }, data: optionData });
          else await transaction.customOption.create({ data: { ...optionData, optionGroupId: savedGroup.id } });
        }
      }
      return { itemId: item.id };
    });
  }

  async updateListing(merchantId: string, itemId: string, listed: boolean) {
    if (typeof listed !== 'boolean') throw new BadRequestException('上架狀態無效');
    return this.prisma.$transaction(async (transaction) => {
      await this.activeMerchant(transaction, merchantId);
      await this.ownItem(transaction, merchantId, itemId);
      await transaction.item.update({ where: { id: itemId }, data: { listed } });
      return { itemId, listed };
    });
  }

  async saveCategory(merchantId: string, details: CategoryDetails, categoryId?: string) {
    const name = requiredText(details.name, '分類名稱');
    return this.prisma.$transaction(async (transaction) => {
      await this.activeMerchant(transaction, merchantId);
      if (categoryId) {
        const category = await transaction.category.findUnique({ where: { id: categoryId } });
        if (category?.merchantId !== merchantId) throw new ForbiddenException('僅能管理自家分類');
      }
      const category = categoryId
        ? await transaction.category.update({ where: { id: categoryId }, data: { name } })
        : await transaction.category.create({ data: { merchantId, name } });
      return { categoryId: category.id };
    });
  }

  async deleteCategory(merchantId: string, categoryId: string) {
    return this.prisma.$transaction(async (transaction) => {
      await this.activeMerchant(transaction, merchantId);
      const category = await transaction.category.findUnique({ where: { id: categoryId } });
      if (category?.merchantId !== merchantId) throw new ForbiddenException('僅能管理自家分類');
      const items = await transaction.item.findMany({ where: { categoryId }, select: { id: true } });
      await transaction.category.delete({ where: { id: categoryId } });
      return { uncategorizedItemIds: items.map((item) => item.id) };
    });
  }

  async deleteItem(merchantId: string, itemId: string) {
    return this.prisma.$transaction(async (transaction) => {
      await this.activeMerchant(transaction, merchantId);
      await this.ownItem(transaction, merchantId, itemId);
      const pending = await transaction.orderLine.count({ where: { itemId, suborder: { status: 'PENDING' } } });
      if (pending > 0) throw new BadRequestException('待接單子訂單仍包含此品項，請先下架或處理子訂單');
      await transaction.item.delete({ where: { id: itemId } });
      return { itemId };
    });
  }

  async saveFixedDiscount(merchantId: string, amount: Amount) {
    const exact = exactAmount(amount, '固定減額');
    const discount = storeAmount(amountValue(exact));
    return this.prisma.$transaction(async transaction => {
      await this.activeMerchant(transaction, merchantId);
      await transaction.merchant.update({ where: { id: merchantId }, data: { fixedDiscount: discount.legacy, fixedDiscountExact: discount.exact } });
      return { merchantId, fixedDiscount: amountValue(exact) };
    });
  }

  async validateSelection(itemId: string, selectedOptionIds: string[]) {
    const item = await this.prisma.item.findUnique({ where: { id: itemId }, include: itemRelations });
    if (!item) throw new NotFoundException('品項不存在');
    validateItemOptions(item, selectedOptionIds);
    return item;
  }

  async cartItem(itemId: string, selectedOptionIds: string[]) {
    const item = await this.validateSelection(itemId, selectedOptionIds);
    const merchant = await this.prisma.merchant.findUniqueOrThrow({ where: { id: item.merchantId } });
    if (!merchant.active || !itemView(item).sellable) throw new BadRequestException('品項目前不可選購');
    return { ...itemView(item), merchantName: merchant.name,
      fixedDiscount: merchant.fixedDiscount === null ? null : readAmount(merchant.fixedDiscount, merchant.fixedDiscountExact) };
  }
}

@Controller('catalog')
export class CatalogController {
  constructor(private readonly catalog: CatalogService) {}
  @Get('merchants')
  findMerchants(@Query('nameSort') nameSort?: SortDirection) { return this.catalog.findMerchants(nameSort); }
  @Get('merchants/:merchantId/menu')
  findMenu(@Param('merchantId') merchantId: string, @Query() query: MenuQuery) { return this.catalog.findMenu(merchantId, query); }
  @Get('search')
  search(@Query() query: CatalogSearch) { return this.catalog.search(query); }
}

@Controller('merchant/catalog')
export class MerchantCatalogController {
  constructor(private readonly catalog: CatalogService, private readonly accounts: AccountsService) {}
  private merchant(request: SessionRequest) { return this.accounts.requireRole(request, 'merchant').merchantId!; }
  @Get()
  findOwnCatalog(@Req() request: SessionRequest) { return this.catalog.findOwnCatalog(this.merchant(request)); }
  @Post('items')
  createItem(@Req() request: SessionRequest, @Body() details: ItemDetails) { return this.catalog.saveItem(this.merchant(request), details); }
  @Put('items/:itemId')
  editItem(@Req() request: SessionRequest, @Param('itemId') itemId: string, @Body() details: ItemDetails) { return this.catalog.saveItem(this.merchant(request), details, itemId); }
  @Patch('items/:itemId/listing')
  changeListing(@Req() request: SessionRequest, @Param('itemId') itemId: string, @Body('listed') listed: boolean) { return this.catalog.updateListing(this.merchant(request), itemId, listed); }
  @Delete('items/:itemId')
  deleteItem(@Req() request: SessionRequest, @Param('itemId') itemId: string) { return this.catalog.deleteItem(this.merchant(request), itemId); }
  @Post('categories')
  addCategory(@Req() request: SessionRequest, @Body() details: CategoryDetails) { return this.catalog.saveCategory(this.merchant(request), details); }
  @Put('categories/:categoryId')
  editCategory(@Req() request: SessionRequest, @Param('categoryId') categoryId: string, @Body() details: CategoryDetails) { return this.catalog.saveCategory(this.merchant(request), details, categoryId); }
  @Delete('categories/:categoryId')
  deleteCategory(@Req() request: SessionRequest, @Param('categoryId') categoryId: string) { return this.catalog.deleteCategory(this.merchant(request), categoryId); }
  @Put('fixed-discount')
  setFixedDiscount(@Req() request: SessionRequest, @Body('amount') amount: Amount) { return this.catalog.saveFixedDiscount(this.merchant(request), amount); }
}
