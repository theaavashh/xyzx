export interface CategoryCardItem {
  id: string;
  title: string;
  buttonText: string;
  image: string;
  link: string;
  isActive: boolean;
  order: number;
  createdAt: string;
  updatedAt: string;
}

export interface CategoryCardForm {
  title: string;
  buttonText: string;
  image: string;
  link: string;
  isActive: boolean;
  order: number;
}
