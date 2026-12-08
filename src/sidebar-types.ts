/** Serializable, profile-local Teamwork sidebar preferences. */
export interface SidebarPreferences {
  mode: 'single' | 'teams';
  name: 'short' | 'full' | 'custom';
  customName: string;
  logo: string;
}
