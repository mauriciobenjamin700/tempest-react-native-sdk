# Imaging (image processing on the phone)

Shrink a photo before uploading, make thumbnails, crop, rotate, mirror and change formats, all
on the device. The `tempest-react-native-sdk/imaging` subpath has the same API as
`tempest-react-sdk/imaging` (web), built on
[`expo-image-manipulator`](https://docs.expo.dev/versions/v58.0.0/sdk/imagemanipulator/).

```tsx
import { resizeImage } from 'tempest-react-native-sdk/imaging';

export async function shrinkPhoto(photoUri: string) {
  const small = await resizeImage(photoUri, { width: 1280, height: 1280, type: 'image/webp' });
  console.log(small.uri, small.width, small.height, small.bytes);
}
```

## Installation

```bash
npx expo install expo-image-manipulator
```

`expo-image-manipulator` ships in Expo Go, so the module works without a development build.

!!! info "Difference from the web"
    - **Input:** on the web, an image is a `Blob`, `File`, bitmap, canvas or element. Here it
      is always a **URI** (`ImageSource = string`) that `expo-image-manipulator` can open: the
      `file://` the camera or the image picker returns, a `data:` URI or, on web, a URL.
    - **Output:** the web returns a `blob`. Here every operation returns a `ProcessedImage`
      with the file in the cache directory (`uri`) **and** the same bytes as `base64`, to
      upload without a file-system module.
    - **Not ported:** grabbing a video frame and off-main-thread processing
      (`OffscreenCanvas`/worker). `expo-image-manipulator` already runs natively.

## The result: `ProcessedImage`

| Field | Type | What it is |
| --- | --- | --- |
| `uri` | `string` | File written to the cache directory. Hand it to an `<Image>` or to the upload. |
| `base64` | `string` | The same bytes, base64-encoded. |
| `width`, `height` | `number` | Final dimensions. |
| `type` | `string` | MIME type written. |
| `bytes` | `number` | File size, computed from the base64 (`base64ByteLength`). |

Every function accepts the `EncodeOptions`:

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `type` | `'image/jpeg' \| 'image/png' \| 'image/webp' \| 'image/avif'` | `'image/jpeg'` (`DEFAULT_TYPE`) | Output format. `image/avif` cannot be encoded on Android/iOS. |
| `quality` | `number` | `0.85` (`DEFAULT_QUALITY`) | `0` to `1`; ignored for PNG. |

!!! warning "Re-encoding drops EXIF"
    Every operation re-encodes the image, which **removes EXIF, GPS coordinates included**.
    Good for privacy, but if you need the location, read it first.

## Resizing: `resizeImage`

`resizeImage(source, options)` fits the image into a box and re-encodes it.

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `width`, `height` | `number` | — | The box. With only one of them, the other follows the aspect ratio. |
| `fit` | `'contain' \| 'cover' \| 'fill' \| 'pad'` | `'contain'` | How to fit. |
| `withoutEnlargement` | `boolean` | `true` | Never upscale. |
| `background` | `string` | `'#ffffff'` (`DEFAULT_BACKGROUND`) | Color of the `pad` bands (web only). |
| `type`, `quality` | — | — | The `EncodeOptions`. |

| `fit` | Result |
| --- | --- |
| `contain` | Fits entirely in the box; the output can be smaller than the box on one side. |
| `cover` | Covers the whole box and crops the excess, centered. |
| `fill` | Stretches to the exact size, ignoring the aspect ratio. |
| `pad` | On the web, `contain` padded with `background` up to the exact size. |

!!! warning "`pad` becomes `contain` on Android and iOS"
    `expo-image-manipulator`'s `extent` only exists on web, so on a phone `pad` behaves like
    `contain` and the output does **not** have the box's exact size. If you need an exact
    square, use `cover` (crops) or `fill` (stretches). Native `expo-image-manipulator` has
    no other operation that grows the canvas, so the SDK cannot draw the bands; a development
    build warns once with `console.warn`.

`layoutResize(source, box, fit, withoutEnlargement)` is the math behind `resizeImage`,
exported for anyone who wants the final size without processing the image.

## Fitting a byte budget: `compressToTarget`

Resizes and binary-searches the quality until the image fits `maxBytes`, with the same
algorithm and result as the web.

```tsx
import { compressToTarget } from 'tempest-react-native-sdk/imaging';

export async function prepareUpload(photoUri: string) {
  const result = await compressToTarget(photoUri, {
    maxBytes: 300_000,
    width: 1600,
    height: 1600,
    type: 'image/jpeg',
  });
  if (!result.withinBudget) {
    console.warn(`Did not fit: ${result.bytes} bytes at quality ${result.quality}`);
  }
  return result.base64;
}
```

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `maxBytes` | `number` | required | Byte budget. |
| `minQuality` | `number` | `0.4` (`DEFAULT_MIN_QUALITY`) | Lowest quality tried. |
| `maxQuality` | `number` | `0.92` (`DEFAULT_MAX_QUALITY`) | Quality of the first attempt. |
| `steps` | `number` | `6` (`DEFAULT_COMPRESS_STEPS`) | Binary-search steps. |
| others | — | — | The `resizeImage` options. |

The returned `CompressedImage` is a `ProcessedImage` plus `quality` (the quality it settled
on), `attempts` (how many encodes) and `withinBudget`.

!!! tip "Not fitting is not an error"
    When even the minimum quality does not fit, the function returns the smallest version with
    `withinBudget: false` instead of throwing. Lower `width`/`height` and try again.

!!! warning "PNG ignores quality"
    PNG is lossless and its encoder ignores `quality`, so with `type: 'image/png'` the
    function encodes **once** (`attempts: 1`, `quality` = `maxQuality`) instead of repeating
    the same encode in a binary search, and `withinBudget` says whether it fits. To fit a
    budget, lower `width`/`height` or use JPEG or WebP.

## Crop, rotate, mirror, re-encode

```tsx
import { cropImage, encodeImage, flipImage, rotateImage } from 'tempest-react-native-sdk/imaging';

export async function editPhoto(photoUri: string) {
  const cropped = await cropImage(photoUri, { x: 100, y: 50, width: 800, height: 600 });
  const rotated = await rotateImage(cropped.uri, 90);
  const mirrored = await flipImage(rotated.uri, { horizontal: true }, { type: 'image/png' });
  return encodeImage(mirrored.uri, { type: 'image/jpeg', quality: 0.7 });
}
```

| Function | Description |
| --- | --- |
| `cropImage(source, rect, options?)` | Crops the `CropRect` (`x`, `y`, `width`, `height` in source pixels), clamped to the image. |
| `rotateImage(source, degrees, options?)` | Rotates by multiples of 90° (positive = clockwise). Any other angle throws `RangeError`. |
| `flipImage(source, axes, options?)` | Mirrors with `{ horizontal?, vertical? }`. |
| `encodeImage(source, options?)` | Only changes format and/or quality. |

## Several thumbnails from one decode: `createThumbnails`

The image is decoded once and every thumbnail comes from it, with no second decode.

```tsx
import { createThumbnails } from 'tempest-react-native-sdk/imaging';

export async function makeThumbnails(photoUri: string) {
  const thumbs = await createThumbnails(
    photoUri,
    [
      { name: 'avatar', size: 128 },
      { name: 'card', size: 480 },
      { name: 'full', size: 1600, encode: { quality: 0.9 } },
    ],
    { type: 'image/webp' },
  );
  return thumbs.find((t) => t.name === 'avatar')?.uri;
}
```

Each `ThumbnailSpec` has a `name`, a `size` (longest edge in pixels; never upscales) and an
optional `encode` that overrides the shared options. Each `Thumbnail` is a `ProcessedImage`
with its `name`, in `specs` order.

## Info and formats

```tsx
import { bestSupportedType, readImageInfo } from 'tempest-react-native-sdk/imaging';

export async function inspect(photoUri: string) {
  const info = await readImageInfo(photoUri);
  console.log(info.width, info.height, info.type, info.bytes, info.aspectRatio);
  const type = await bestSupportedType(['image/avif', 'image/webp', 'image/jpeg']);
  console.log(type);
}
```

| Function | Description |
| --- | --- |
| `readImageInfo(source)` | `ImageInfo` (`width`, `height`, `type`, `bytes`, `aspectRatio`) without re-encoding. `type` comes from the `data:` URI or the extension (empty when unknown); `bytes` is read with `fetch` and is `0` when it cannot be. |
| `supportsImageType(type)` | Whether the platform encodes the format (JPEG, PNG and WebP; not AVIF). |
| `bestSupportedType(preferences?)` | The first encodable format in the list (default `['image/webp', 'image/jpeg']`), with JPEG as the fallback. |
| `base64ByteLength(base64)` | How many bytes a base64 string carries. |
| `measurePhotoLuminance(source)` | Downscales the photo to a PNG with a `256` px max edge (`expo-image-manipulator`), decodes it in pure JS (non-interlaced, color types `0`/`2`/`4`/`6`, 8- or 16-bit), and returns the mean BT.709 luminance (`0`–`255`). The downscaled PNG stays in the app cache until the OS clears it. |

## In React: `useImageProcessing`

The hook wraps `resizeImage` and `compressToTarget` with state and ignores updates after
unmount. The promises still reject on failure.

```tsx
import { Button, Image, Text, View } from 'react-native';

import { useImageProcessing } from 'tempest-react-native-sdk/imaging';

export function AvatarUpload({ photoUri }: { photoUri: string }) {
  const { compress, result, isWorking, error } = useImageProcessing();

  return (
    <View>
      <Button
        title={isWorking ? 'Compressing…' : 'Prepare photo'}
        disabled={isWorking}
        onPress={() => {
          void compress(photoUri, { maxBytes: 200_000, width: 512, height: 512, fit: 'cover' });
        }}
      />
      {error && <Text>{error.message}</Text>}
      {result && <Image source={{ uri: result.uri }} style={{ width: 128, height: 128 }} />}
    </View>
  );
}
```

| Returns | Type | Description |
| --- | --- | --- |
| `resize(source, options?)` | `Promise<ProcessedImage>` | `resizeImage` with state. |
| `compress(source, options)` | `Promise<CompressedImage>` | `compressToTarget` with state. |
| `result` | `ProcessedImage \| null` | The latest result. |
| `status` | `'idle' \| 'working' \| 'done' \| 'error'` | Where it is. |
| `error` | `Error \| null` | The latest failure. |
| `isWorking` | `boolean` | `status === 'working'`. |

`useImagePreview(source)` exists for parity: on the web it turns a `Blob` into an object URL;
here every image already is a URI, so it returns `{ url: source ?? null }`.

## Errors

All of them extend `ImagingError`, with a literal `name`.

| Error | When |
| --- | --- |
| `ImagingUnavailableError` | `expo-image-manipulator` is not available in the runtime. |
| `ImageDecodeError` | The URI could not be opened as an image. |
| `ImageEncodeError` | `expo-image-manipulator` could not write the result. |
| `UnsupportedImageTypeError` | The requested format cannot be encoded here (`image/avif` on Android/iOS). Thrown instead of silently writing another format. |

`rotateImage` with an angle that is not a multiple of 90 throws `RangeError`.

```tsx
import { encodeImage, ImagingError, UnsupportedImageTypeError } from 'tempest-react-native-sdk/imaging';

export async function toAvif(photoUri: string) {
  try {
    return await encodeImage(photoUri, { type: 'image/avif' });
  } catch (error) {
    if (error instanceof UnsupportedImageTypeError) {
      return encodeImage(photoUri, { type: 'image/webp' });
    }
    if (error instanceof ImagingError) {
      console.warn(error.name, error.message);
    }
    throw error;
  }
}
```

## Recap

- Install `expo-image-manipulator`; it works in Expo Go.
- Input is a URI and the output carries `uri` and `base64`.
- `resizeImage` to fit a box, `compressToTarget` to fit a byte budget, `createThumbnails` for
  several outputs from one decode.
- `pad` becomes `contain` on a phone (with a development warning); `compressToTarget`
  encodes a PNG once; `image/avif` throws `UnsupportedImageTypeError`.
- Every operation drops EXIF, GPS included.
- To feed [`/vision`](vision.md), shrink the photo here before decoding its pixels.
