// Small lucide-style stroke icons used across the app.
type P = { size?: number };
const svg = (path: React.ReactNode, size = 18) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{path}</svg>
);

export const IconDashboard = ({ size }: P) => svg(<><rect x="3" y="3" width="7" height="7" rx="1" /><rect x="14" y="3" width="7" height="7" rx="1" /><rect x="3" y="14" width="7" height="7" rx="1" /><rect x="14" y="14" width="7" height="7" rx="1" /></>, size);
export const IconScan = ({ size }: P) => svg(<><circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="4" /><path d="M12 3v3M12 18v3M3 12h3M18 12h3" /></>, size);
export const IconAssets = ({ size }: P) => svg(<><rect x="3" y="4" width="18" height="6" rx="1.5" /><rect x="3" y="14" width="18" height="6" rx="1.5" /><path d="M7 7h.01M7 17h.01" /></>, size);
export const IconFindings = ({ size }: P) => svg(<><path d="M12 3l8 3v5c0 5-3.5 8-8 10-4.5-2-8-5-8-10V6z" /><path d="M12 8v4M12 16h.01" /></>, size);
export const IconGraph = ({ size }: P) => svg(<><circle cx="18" cy="5" r="3" /><circle cx="6" cy="12" r="3" /><circle cx="18" cy="19" r="3" /><path d="M8.6 10.7l6.8-4M8.6 13.3l6.8 4" /></>, size);
export const IconReport = ({ size }: P) => svg(<><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" /><path d="M14 3v5h5M9 13h6M9 17h6" /></>, size);
export const IconSettings = ({ size }: P) => svg(<><path d="M4 6h10M4 12h16M4 18h7" /><circle cx="17" cy="6" r="2.2" /><circle cx="9" cy="18" r="2.2" /></>, size);
export const IconSearch = ({ size }: P) => svg(<><circle cx="11" cy="11" r="7" /><path d="M21 21l-4-4" /></>, size);
export const IconPlus = ({ size }: P) => svg(<path d="M12 5v14M5 12h14" />, size);
export const IconPlay = ({ size = 17 }: P) => <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z" /></svg>;
export const IconStop = ({ size = 14 }: P) => <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6" y="6" width="12" height="12" rx="2" /></svg>;
export const IconCheck = ({ size }: P) => svg(<path d="M5 12l5 5L20 7" />, size);
export const IconDownload = ({ size }: P) => svg(<><path d="M12 3v12M7 10l5 5 5-5M5 21h14" /></>, size);
export const IconSpinner = ({ size }: P) => svg(<path d="M21 12a9 9 0 1 1-6.2-8.5" />, size);
