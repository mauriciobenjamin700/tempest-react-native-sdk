# Imaging (processamento de imagem no celular)

Reduzir a foto antes do upload, gerar miniaturas, cortar, girar, espelhar e trocar de
formato, tudo no aparelho. O subpath `tempest-react-native-sdk/imaging` tem a mesma API do
`tempest-react-sdk/imaging` (web), em cima do
[`expo-image-manipulator`](https://docs.expo.dev/versions/v58.0.0/sdk/imagemanipulator/).

```tsx
import { resizeImage } from 'tempest-react-native-sdk/imaging';

export async function shrinkPhoto(photoUri: string) {
  const small = await resizeImage(photoUri, { width: 1280, height: 1280, type: 'image/webp' });
  console.log(small.uri, small.width, small.height, small.bytes);
}
```

## Instalação

```bash
npx expo install expo-image-manipulator
```

O `expo-image-manipulator` já vem no Expo Go, então o módulo funciona sem development build.

!!! info "Diferença do web"
    - **Entrada:** no web, uma imagem é `Blob`, `File`, bitmap, canvas ou elemento. Aqui ela é
      sempre um **URI** (`ImageSource = string`) que o `expo-image-manipulator` consegue
      abrir: o `file://` que a câmera ou o seletor de imagens devolvem, um `data:` URI ou, no
      web, uma URL.
    - **Saída:** no web vem um `blob`. Aqui toda operação devolve um `ProcessedImage` com o
      arquivo no diretório de cache (`uri`) **e** os mesmos bytes em `base64`, para enviar
      sem precisar de um módulo de arquivos.
    - **Não portado:** captura de frame de vídeo e o processamento fora da main thread
      (`OffscreenCanvas`/worker). O `expo-image-manipulator` já roda no lado nativo.

## O resultado: `ProcessedImage`

| Campo | Tipo | O que é |
| --- | --- | --- |
| `uri` | `string` | Arquivo gerado no diretório de cache. Passe para um `<Image>` ou para o upload. |
| `base64` | `string` | Os mesmos bytes, em base64. |
| `width`, `height` | `number` | Dimensões finais. |
| `type` | `string` | Tipo MIME gravado. |
| `bytes` | `number` | Tamanho do arquivo, calculado pelo base64 (`base64ByteLength`). |

Todas as funções aceitam as opções de codificação `EncodeOptions`:

| Opção | Tipo | Padrão | Descrição |
| --- | --- | --- | --- |
| `type` | `'image/jpeg' \| 'image/png' \| 'image/webp' \| 'image/avif'` | `'image/jpeg'` (`DEFAULT_TYPE`) | Formato de saída. `image/avif` não é codificável no Android/iOS. |
| `quality` | `number` | `0.85` (`DEFAULT_QUALITY`) | De `0` a `1`; ignorada no PNG. |

!!! warning "Reencodar apaga o EXIF"
    Toda operação reencoda a imagem, e isso **remove o EXIF, inclusive as coordenadas de
    GPS**. É bom para privacidade, mas se você precisa da localização, leia antes.

## Redimensionar: `resizeImage`

`resizeImage(source, options)` encaixa a imagem numa caixa e reencoda.

| Opção | Tipo | Padrão | Descrição |
| --- | --- | --- | --- |
| `width`, `height` | `number` | — | A caixa. Com só um dos dois, o outro segue a proporção. |
| `fit` | `'contain' \| 'cover' \| 'fill' \| 'pad'` | `'contain'` | Como encaixar. |
| `withoutEnlargement` | `boolean` | `true` | Nunca aumenta a imagem. |
| `background` | `string` | `'#ffffff'` (`DEFAULT_BACKGROUND`) | Cor da faixa do `pad` (só no web). |
| `type`, `quality` | — | — | As de `EncodeOptions`. |

| `fit` | Resultado |
| --- | --- |
| `contain` | Cabe inteira na caixa; a saída pode ser menor que a caixa num dos lados. |
| `cover` | Cobre a caixa inteira e corta o excesso, centralizado. |
| `fill` | Estica para o tamanho exato, sem manter a proporção. |
| `pad` | No web, `contain` com faixas de `background` até o tamanho exato. |

!!! warning "`pad` vira `contain` no Android e no iOS"
    O `extent` do `expo-image-manipulator` só existe no web, então no celular `pad` se
    comporta como `contain` e a saída **não** tem o tamanho exato da caixa. Se você precisa
    de um quadrado exato, use `cover` (corta) ou `fill` (estica). O `expo-image-manipulator`
    nativo não tem outra operação que aumente a tela, então o SDK não tem como desenhar as
    faixas; em build de desenvolvimento ele avisa uma vez com `console.warn`.

`layoutResize(source, box, fit, withoutEnlargement)` é a conta por trás do `resizeImage`,
exportada para quem quer saber o tamanho final sem processar a imagem.

## Caber num limite de bytes: `compressToTarget`

Redimensiona e faz uma busca binária na qualidade até a imagem caber em `maxBytes`, com o
mesmo algoritmo e resultado do web.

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
    console.warn(`Não coube: ${result.bytes} bytes na qualidade ${result.quality}`);
  }
  return result.base64;
}
```

| Opção | Tipo | Padrão | Descrição |
| --- | --- | --- | --- |
| `maxBytes` | `number` | obrigatório | Orçamento em bytes. |
| `minQuality` | `number` | `0.4` (`DEFAULT_MIN_QUALITY`) | Qualidade mais baixa testada. |
| `maxQuality` | `number` | `0.92` (`DEFAULT_MAX_QUALITY`) | Qualidade da primeira tentativa. |
| `steps` | `number` | `6` (`DEFAULT_COMPRESS_STEPS`) | Passos da busca binária. |
| demais | — | — | As de `resizeImage`. |

O `CompressedImage` devolvido é um `ProcessedImage` mais `quality` (a qualidade escolhida),
`attempts` (quantas codificações) e `withinBudget`.

!!! tip "Não caber não é erro"
    Quando nem a qualidade mínima cabe, a função devolve a menor versão com
    `withinBudget: false` em vez de lançar. Diminua `width`/`height` e tente de novo.

!!! warning "PNG ignora a qualidade"
    O PNG é sem perda e o codificador ignora `quality`, então com `type: 'image/png'` a
    função codifica **uma vez** (`attempts: 1`, `quality` = `maxQuality`) em vez de repetir a
    mesma codificação numa busca binária, e `withinBudget` diz se coube. Para caber num
    orçamento, diminua `width`/`height` ou use JPEG ou WebP.

## Cortar, girar, espelhar, reencodar

```tsx
import { cropImage, encodeImage, flipImage, rotateImage } from 'tempest-react-native-sdk/imaging';

export async function editPhoto(photoUri: string) {
  const cropped = await cropImage(photoUri, { x: 100, y: 50, width: 800, height: 600 });
  const rotated = await rotateImage(cropped.uri, 90);
  const mirrored = await flipImage(rotated.uri, { horizontal: true }, { type: 'image/png' });
  return encodeImage(mirrored.uri, { type: 'image/jpeg', quality: 0.7 });
}
```

| Função | Descrição |
| --- | --- |
| `cropImage(source, rect, options?)` | Corta o `CropRect` (`x`, `y`, `width`, `height` em pixels da origem), ajustado para dentro da imagem. |
| `rotateImage(source, degrees, options?)` | Gira em múltiplos de 90° (positivo = horário). Outro ângulo lança `RangeError`. |
| `flipImage(source, axes, options?)` | Espelha com `{ horizontal?, vertical? }`. |
| `encodeImage(source, options?)` | Só troca formato e/ou qualidade. |

## Várias miniaturas de uma decodificação: `createThumbnails`

A imagem é decodificada uma vez só e cada miniatura sai dela, sem decodificar de novo.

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

Cada `ThumbnailSpec` tem `name`, `size` (maior lado em pixels; nunca aumenta) e `encode`
opcional, que sobrescreve as opções compartilhadas. Cada `Thumbnail` é um `ProcessedImage`
com `name`, na ordem de `specs`.

## Informações e formatos

```tsx
import { bestSupportedType, readImageInfo } from 'tempest-react-native-sdk/imaging';

export async function inspect(photoUri: string) {
  const info = await readImageInfo(photoUri);
  console.log(info.width, info.height, info.type, info.bytes, info.aspectRatio);
  const type = await bestSupportedType(['image/avif', 'image/webp', 'image/jpeg']);
  console.log(type);
}
```

| Função | Descrição |
| --- | --- |
| `readImageInfo(source)` | `ImageInfo` (`width`, `height`, `type`, `bytes`, `aspectRatio`) sem reencodar. `type` vem do `data:` URI ou da extensão (vazio se desconhecido); `bytes` é lido com `fetch` e fica `0` quando não dá. |
| `supportsImageType(type)` | Se a plataforma codifica o formato (JPEG, PNG e WebP; AVIF não). |
| `bestSupportedType(preferences?)` | O primeiro formato codificável da lista (padrão `['image/webp', 'image/jpeg']`), com JPEG como reserva. |
| `base64ByteLength(base64)` | Quantos bytes um texto base64 carrega. |
| `measurePhotoLuminance(source)` | Reduz a foto para um PNG com maior lado `256` px (`expo-image-manipulator`), decodifica em JS puro (não entrelaçado, cores `0`/`2`/`4`/`6`, 8 ou 16 bits) e devolve a luminância média BT.709 (`0`–`255`). O PNG reduzido fica no cache do app até o sistema limpar. |

## No React: `useImageProcessing`

O hook embrulha `resizeImage` e `compressToTarget` com estado e ignora atualizações depois
de desmontar. As promises continuam rejeitando em caso de falha.

```tsx
import { Button, Image, Text, View } from 'react-native';

import { useImageProcessing } from 'tempest-react-native-sdk/imaging';

export function AvatarUpload({ photoUri }: { photoUri: string }) {
  const { compress, result, isWorking, error } = useImageProcessing();

  return (
    <View>
      <Button
        title={isWorking ? 'Comprimindo…' : 'Preparar foto'}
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

| Retorno | Tipo | Descrição |
| --- | --- | --- |
| `resize(source, options?)` | `Promise<ProcessedImage>` | `resizeImage` com estado. |
| `compress(source, options)` | `Promise<CompressedImage>` | `compressToTarget` com estado. |
| `result` | `ProcessedImage \| null` | O último resultado. |
| `status` | `'idle' \| 'working' \| 'done' \| 'error'` | Onde está. |
| `error` | `Error \| null` | A última falha. |
| `isWorking` | `boolean` | `status === 'working'`. |

`useImagePreview(source)` existe por paridade: no web ele transforma um `Blob` em object URL;
aqui toda imagem já é um URI, então ele devolve `{ url: source ?? null }`.

## Erros

Todos estendem `ImagingError`, com `name` literal.

| Erro | Quando |
| --- | --- |
| `ImagingUnavailableError` | O `expo-image-manipulator` não está disponível no runtime. |
| `ImageDecodeError` | O URI não pôde ser aberto como imagem. |
| `ImageEncodeError` | O `expo-image-manipulator` não conseguiu gravar o resultado. |
| `UnsupportedImageTypeError` | O formato pedido não é codificável aqui (`image/avif` no Android/iOS). Lançado em vez de gravar outro formato calado. |

`rotateImage` com ângulo que não é múltiplo de 90 lança `RangeError`.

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

## Recapitulando

- Instale `expo-image-manipulator`; funciona no Expo Go.
- A entrada é um URI e a saída traz `uri` e `base64`.
- `resizeImage` para caber numa caixa, `compressToTarget` para caber num orçamento de bytes,
  `createThumbnails` para várias saídas de uma decodificação.
- `pad` vira `contain` no celular (com aviso em desenvolvimento); PNG é codificado uma vez
  só no `compressToTarget`; `image/avif` lança `UnsupportedImageTypeError`.
- Toda operação apaga o EXIF, GPS incluído.
- Para alimentar o [`/vision`](vision.md), reduza a foto aqui antes de decodificar os pixels.
