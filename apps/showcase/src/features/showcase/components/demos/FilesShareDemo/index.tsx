import { useRef, useState } from 'react';
import { Image, View } from 'react-native';

import { useStyles } from 'tempest-react-native-sdk';
import {
  FileUpload,
  type FileUploadFile,
  ImageCropper,
  type ImageCropperHandle,
  type ImageCropResult,
  ShareActions,
  ShareButton,
} from 'tempest-react-native-sdk/media';
import {
  Badge,
  Button,
  SignaturePad,
  type SignaturePadHandle,
  ThemedText,
} from 'tempest-react-native-sdk/ui';

import { findShowcaseItem } from '../../../data/registry';
import { PlaygroundFrame } from '../../PlaygroundFrame';
import { createStyles } from './styles.module';

const ITEM = findShowcaseItem('files-share')!;
const SAMPLE_IMAGE = 'https://picsum.photos/id/1025/1200/800';
const SHARE_URL = 'https://github.com/mauriciobenjamin700/tempest-react-native-sdk';

export function FilesShareDemo() {
  const styles = useStyles(createStyles);
  const [files, setFiles] = useState<FileUploadFile[]>([]);
  const [rejected, setRejected] = useState(0);
  const [signed, setSigned] = useState(false);
  const [cropped, setCropped] = useState<ImageCropResult | null>(null);
  const cropper = useRef<ImageCropperHandle>(null);
  const pad = useRef<SignaturePadHandle>(null);

  return (
    <PlaygroundFrame item={ITEM}>
      <View style={styles.stack}>
        <View style={styles.section}>
          <ThemedText type="smallBold">FileUpload</ThemedText>
          <FileUpload
            label="Anexos"
            subtitle="Imagens ou PDF, até 5 MB"
            accept="image/*,application/pdf"
            maxSize={5 * 1024 * 1024}
            multiple
            value={files}
            onChange={setFiles}
            onReject={(list) => setRejected(list.length)}
          />
          {rejected > 0 ? <Badge label={`${rejected} arquivo(s) recusado(s)`} variant="warning" /> : null}
        </View>

        <View style={styles.section}>
          <ThemedText type="smallBold">ImageCropper</ThemedText>
          <ImageCropper ref={cropper} src={SAMPLE_IMAGE} shape="circle" maxSize={512} />
          <View style={styles.actionsRow}>
            <Button size="sm" label="Recortar" onPress={() => void cropper.current?.crop().then(setCropped)} />
          </View>
          {cropped ? (
            <Image source={{ uri: cropped.uri }} style={styles.thumb} />
          ) : null}
        </View>

        <View style={styles.section}>
          <ThemedText type="smallBold">SignaturePad</ThemedText>
          <SignaturePad ref={pad} height={140} onEmptyChange={(empty) => setSigned(!empty)} />
          <Badge label={signed ? 'Assinado' : 'Aguardando assinatura'} variant={signed ? 'success' : 'neutral'} />
        </View>

        <View style={styles.section}>
          <ThemedText type="smallBold">ShareButton · ShareActions</ThemedText>
          <View style={styles.actionsRow}>
            <ShareButton url={SHARE_URL} title="Tempest SDK" />
            <ShareButton url={SHARE_URL} iconOnly />
          </View>
          <ShareActions url={SHARE_URL} title="Tempest SDK" text="Conheça o Tempest SDK" />
        </View>
      </View>
    </PlaygroundFrame>
  );
}
