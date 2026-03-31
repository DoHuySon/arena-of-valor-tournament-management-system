export interface Notification {
  id: number;
  title: string;
  message: string;
  actionUrl: string;
  read: boolean;
  createdAt: string;
  dataJson: string;
}

export interface NotificationPage {
  content: Notification[];
  totalElements: number;
  totalPages: number;
  number: number;
  size: number;
}

export interface NotificationMessage {
  id: number;
  title: string;
  message: string;
  actionUrl: string;
  read: boolean;
  createdAt: string;
  dataJson: string;
  type: string;
}