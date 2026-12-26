import { StyleSheet } from 'react-native';

export const CAMERA_WHITE = '#ffffff';
export const CAMERA_BLACK = '#000000';
export const CAMERA_MUTED = 'rgba(255, 255, 255, 0.72)';
export const CAMERA_SURFACE = 'rgba(0, 0, 0, 0.72)';
export const CAMERA_WARNING_BG = 'rgba(245, 158, 11, 0.24)';
export const CAMERA_WARNING_FG = '#fde68a';
export const CAMERA_SUCCESS_BG = 'rgba(34, 197, 94, 0.24)';
export const CAMERA_SUCCESS_FG = '#bbf7d0';
export const CAMERA_ERROR_BG = 'rgba(239, 68, 68, 0.24)';
export const CAMERA_ERROR_FG = '#fecaca';

export const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: CAMERA_BLACK,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 12,
    backgroundColor: CAMERA_BLACK,
  },
  iconButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.14)',
  },
  controlDisabled: {
    opacity: 0.45,
  },
  flashButtonInner: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  flashBadgeText: {
    color: CAMERA_WHITE,
    fontSize: 9,
    fontWeight: '700',
    marginTop: 1,
  },
  modeSwitch: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 4,
    borderRadius: 999,
    backgroundColor: 'rgba(255, 255, 255, 0.14)',
    gap: 4,
  },
  modeTab: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 44,
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
  },
  modeTabActive: {
    backgroundColor: CAMERA_WHITE,
  },
  modeLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: CAMERA_WHITE,
  },
  modeLabelActive: {
    color: CAMERA_BLACK,
  },
  preview: {
    flex: 1,
    backgroundColor: CAMERA_BLACK,
  },
  overlay: {
    flex: 1,
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
  },
  lightPill: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: CAMERA_SURFACE,
  },
  lightPillText: {
    fontSize: 13,
    fontWeight: '600',
    color: CAMERA_SUCCESS_FG,
  },
  lightPillTextLow: {
    color: CAMERA_WARNING_FG,
  },
  qrCenter: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 16,
  },
  qrReticle: {
    width: 220,
    height: 220,
    borderWidth: 2,
    borderColor: CAMERA_WHITE,
    borderRadius: 20,
  },
  hintPill: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: CAMERA_SURFACE,
  },
  hintText: {
    fontSize: 13,
    fontWeight: '500',
    color: CAMERA_WHITE,
  },
  errorBanner: {
    marginHorizontal: 16,
    marginTop: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: CAMERA_ERROR_BG,
    alignSelf: 'center',
    maxWidth: '92%',
  },
  errorText: {
    fontSize: 13,
    fontWeight: '600',
    color: CAMERA_ERROR_FG,
    textAlign: 'center',
  },
  bottomBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 28,
    paddingTop: 16,
    backgroundColor: CAMERA_BLACK,
    minHeight: 116,
  },
  thumbButton: {
    width: 48,
    height: 48,
    borderRadius: 10,
    overflow: 'hidden',
    borderWidth: 1.5,
    borderColor: CAMERA_WHITE,
    backgroundColor: 'rgba(255, 255, 255, 0.14)',
  },
  thumbImage: {
    width: '100%',
    height: '100%',
  },
  sideSpacer: {
    width: 48,
    height: 48,
  },
  shutterRing: {
    width: 84,
    height: 84,
    borderRadius: 42,
    borderWidth: 3,
    borderColor: CAMERA_WHITE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  shutterButton: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: CAMERA_WHITE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  shutterDisabled: {
    opacity: 0.65,
  },
  qrResultCard: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 14,
    backgroundColor: 'rgba(255, 255, 255, 0.14)',
    marginRight: 12,
  },
  qrResultBody: {
    flex: 1,
    gap: 2,
  },
  qrResultLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: CAMERA_MUTED,
  },
  qrResultValue: {
    fontSize: 14,
    fontWeight: '600',
    color: CAMERA_WHITE,
  },
  pillAction: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: CAMERA_WHITE,
  },
  pillActionText: {
    fontSize: 13,
    fontWeight: '600',
    color: CAMERA_BLACK,
  },
  reviewRoot: {
    ...StyleSheet.absoluteFill,
    backgroundColor: CAMERA_BLACK,
    justifyContent: 'space-between',
  },
  reviewImage: {
    flex: 1,
    width: '100%',
  },
  reviewFooter: {
    paddingHorizontal: 20,
    paddingTop: 14,
    gap: 12,
    backgroundColor: CAMERA_BLACK,
  },
  reviewMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  reviewDims: {
    fontSize: 13,
    fontWeight: '500',
    color: CAMERA_MUTED,
  },
  statusBanner: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.14)',
  },
  statusBannerLow: {
    backgroundColor: CAMERA_WARNING_BG,
  },
  statusBannerGood: {
    backgroundColor: CAMERA_SUCCESS_BG,
  },
  statusBannerText: {
    fontSize: 14,
    fontWeight: '600',
    color: CAMERA_WHITE,
  },
  statusBannerTextLow: {
    color: CAMERA_WARNING_FG,
  },
  statusBannerTextGood: {
    color: CAMERA_SUCCESS_FG,
  },
  reviewActions: {
    flexDirection: 'row',
    gap: 12,
  },
  reviewButton: {
    flex: 1,
    minHeight: 48,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  reviewButtonSecondary: {
    backgroundColor: 'rgba(255, 255, 255, 0.16)',
  },
  reviewButtonPrimary: {
    backgroundColor: CAMERA_WHITE,
  },
  reviewButtonSecondaryText: {
    fontSize: 15,
    fontWeight: '600',
    color: CAMERA_WHITE,
  },
  reviewButtonPrimaryText: {
    fontSize: 15,
    fontWeight: '600',
    color: CAMERA_BLACK,
  },
});
