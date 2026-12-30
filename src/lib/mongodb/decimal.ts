import { Decimal128, type Document } from "mongodb";

// Every BoxOfficeZone MongoDB collection uses string `_id` values matching the
// original SQL primary keys and Better Auth string IDs.
export interface BozDoc extends Document {
  _id: string;
}

export class MongoAppError extends Error {
  status: number;
  code: string;
  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export type MoneyLike = Decimal128 | number | string | null | undefined;

// Convert Decimal128 / number / numeric string into exact integer cents.
export function toCents(value: MoneyLike): number {
  if (value === null || value === undefined) return 0;
  const raw =
    typeof value === "object" && "_bsontype" in value && value._bsontype === "Decimal128"
      ? value.toString()
      : String(value);
  const num = Number(raw);
  if (!Number.isFinite(num)) {
    throw new MongoAppError(400, "INVALID_AMOUNT", "Invalid numeric amount.");
  }
  return Math.round(num * 100);
}

export function centsToDecimal128(cents: number): Decimal128 {
  if (!Number.isSafeInteger(cents)) {
    throw new MongoAppError(400, "INVALID_AMOUNT", "Amount exceeds safe integer cents.");
  }
  const sign = cents < 0 ? "-" : "";
  const abs = Math.abs(cents);
  const dollars = Math.floor(abs / 100);
  const remainder = String(abs % 100).padStart(2, "0");
  return Decimal128.fromString(`${sign}${dollars}.${remainder}`);
}

export function roundDecimal128(value: MoneyLike): Decimal128 {
  return centsToDecimal128(toCents(value));
}

export function decimalToString(value: MoneyLike): string {
  return centsToDecimal128(toCents(value)).toString();
}

export function decimalToNumber(value: MoneyLike): number {
  return toCents(value) / 100;
}
