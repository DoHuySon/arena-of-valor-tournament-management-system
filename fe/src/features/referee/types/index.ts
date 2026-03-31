export interface ImageModalState {
  isOpen: boolean;
  imageUrl: string;
  title: string;
}

export interface BanModalState {
  isOpen: boolean;
  memberId: number | null;
  memberName: string;
  reason: string;
  evidenceFile: File | null;
  submitting: boolean;
}
