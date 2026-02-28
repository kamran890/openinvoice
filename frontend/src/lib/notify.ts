export type NoticeLevel = 'info' | 'success' | 'error';

export interface NoticeEventDetail {
  message: string;
  level?: NoticeLevel;
}

export function notify(message: string, level: NoticeLevel = 'info') {
  window.dispatchEvent(new CustomEvent<NoticeEventDetail>('openinvoice:notice', { detail: { message, level } }));
}
