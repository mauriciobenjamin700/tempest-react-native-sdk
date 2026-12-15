import * as TempestIOS from '@/sdk/ios';

describe('Tempest SDK iOS entry (@/sdk/ios)', () => {
  it('exports the SwiftUI controls, Liquid Glass, SF Symbols and haptics', () => {
    expect(typeof TempestIOS.DatePicker).toBe('function');
    expect(typeof TempestIOS.Select).toBe('function');
    expect(typeof TempestIOS.Switch).toBe('function');
    expect(typeof TempestIOS.ContextMenu).toBe('function');
    expect(typeof TempestIOS.GlassSurface).toBe('function');
    expect(typeof TempestIOS.useLiquidGlass).toBe('function');
    expect(typeof TempestIOS.canRenderLiquidGlass).toBe('function');
    expect(typeof TempestIOS.SFSymbol).toBe('function');
    expect(typeof TempestIOS.triggerHaptic).toBe('function');
    expect(TempestIOS.HAPTIC_PRESETS).toBeDefined();
  });
});
