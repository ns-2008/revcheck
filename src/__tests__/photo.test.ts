import { describe, expect, it, jest } from '@jest/globals';
import { TurboModuleRegistry } from 'react-native';

import { recognitionAvailability } from '@/lib/warningLights/classifier';
import { modestPictureSize } from '@/lib/warningLights/photo';

describe('camera safety on Android', () => {
  it('picks a photo size that is sharp enough but not huge', () => {
    expect(modestPictureSize(['16320x12240', '4080x3060', '1920x1080', '640x480'])).toBe('1920x1080');
    expect(modestPictureSize(['4080x3060', '8160x6120'])).toBe('4080x3060');
  });

  it('leaves the choice to the camera when nothing suitable is offered', () => {
    expect(modestPictureSize([])).toBeUndefined();
    expect(modestPictureSize(['High', 'Medium', '640x480'])).toBeUndefined();
  });

  it('never touches the native AI engine while no model ships', () => {
    const get = jest.spyOn(TurboModuleRegistry, 'get');
    expect(recognitionAvailability()).toBe('no-model');
    expect(get).not.toHaveBeenCalledWith('NitroModules');
    get.mockRestore();
  });
});
