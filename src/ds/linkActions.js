// Virena uses the arrow leaving a tray for sharing and overlapping sheets for copying.
export const shareIcon = 'upload-linear';
export const copyIcon = 'copy-linear';

export async function shareLink({title, text, url}, device = navigator) {
  if (device.share) {
    try {
      await device.share({title, text, url});
      return 'shared';
    } catch (error) {
      if (error.name === 'AbortError') return 'cancelled';
      throw error;
    }
  }
  await device.clipboard.writeText(url);
  return 'copied';
}
