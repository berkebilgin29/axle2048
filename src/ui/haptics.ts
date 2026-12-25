import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics';

/**
 * Safe @capacitor/haptics wrapper with graceful browser fallback.
 * Never throws in desktop browsers, restricted WebViews, or headless runs.
 */
class HapticsManager {
  private enabled = true;

  public setEnabled(enabled: boolean): void {
    this.enabled = enabled;
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  public impactLight(): void {
    if (!this.enabled) return;
    try {
      void Haptics.impact({ style: ImpactStyle.Light }).catch(() => {});
    } catch {
      // Browser fallback ignored cleanly.
    }
  }

  public impactMedium(): void {
    if (!this.enabled) return;
    try {
      void Haptics.impact({ style: ImpactStyle.Medium }).catch(() => {});
    } catch {
      // Browser fallback ignored cleanly.
    }
  }

  public impactHeavy(): void {
    if (!this.enabled) return;
    try {
      void Haptics.impact({ style: ImpactStyle.Heavy }).catch(() => {});
    } catch {
      // Browser fallback ignored cleanly.
    }
  }

  public notifySuccess(): void {
    if (!this.enabled) return;
    try {
      void Haptics.notification({ type: NotificationType.Success }).catch(() => {});
    } catch {
      // Browser fallback ignored cleanly.
    }
  }

  public notifyWarning(): void {
    if (!this.enabled) return;
    try {
      void Haptics.notification({ type: NotificationType.Warning }).catch(() => {});
    } catch {
      // Browser fallback ignored cleanly.
    }
  }
}

export const haptics = new HapticsManager();
