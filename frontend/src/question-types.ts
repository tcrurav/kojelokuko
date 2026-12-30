import { tr } from "./i18n";
export interface QuestionInput {
  statement: string;
  image?: string | null;
  imageAlt?: string | null;
  leftOption: string;
  rightOption: string;
  correctOption: "LEFT" | "RIGHT";
  explanation: string;
  categoryId: number;
}
export interface BankQuestion extends QuestionInput {
  imageId: number | null;
  category: string;
  isActive: boolean;
  id: number;
  version: number;
}
export interface QuestionList {
  categories: Category[];
  activeTotal: number;
  items: BankQuestion[];
  total: number;
  page: number;
  pageSize: number;
}

export interface Category {
  id: number;
  name: string;
  count: number;
  total: number;
  owned: boolean;
  system: boolean;
  canEdit: boolean;
  isPublic: boolean;
}
export function categoryLabel(c: Category) {
  return (
    c.name +
    " · " +
    (c.system
      ? tr("Documentación")
      : c.owned
        ? c.isPublic
          ? tr("Tuya, pública")
          : tr("Privada")
        : tr("Compartida #") + c.id)
  );
}
