import { View } from 'react-native';

import { useStyles } from 'tempest-react-native-sdk';
import { formatDuration } from 'tempest-react-native-sdk/audio';
import { useAudio, useAudioRecorder, useMicrophone } from 'tempest-react-native-sdk/hooks';
import { Badge, type BadgeTone, Button, Progress, ThemedText } from 'tempest-react-native-sdk/ui';

import { findShowcaseItem } from '../../../data/registry';
import { PlaygroundFrame } from '../../PlaygroundFrame';
import { createStyles } from './styles.module';

const ITEM = findShowcaseItem('audio')!;

const STATUS_TONE: Record<string, BadgeTone> = {
  idle: 'neutral',
  recording: 'danger',
  paused: 'warning',
  stopped: 'success',
};

export function AudioDemo() {
  const styles = useStyles(createStyles);
  const mic = useMicrophone();
  const recorder = useAudioRecorder(mic.stream, { maxDurationMs: 60_000 });
  const audio = useAudio();
  const active = recorder.status === 'recording' || recorder.status === 'paused';

  const controls = (
    <View style={styles.row}>
      <Button
        size="sm"
        variant="secondary"
        label={mic.status === 'ready' ? 'Microfone liberado' : 'Liberar microfone'}
        disabled={mic.status === 'ready' || mic.status === 'requesting'}
        onPress={mic.start}
      />
    </View>
  );

  return (
    <PlaygroundFrame item={ITEM} controls={controls}>
      <View style={styles.stack}>
        <View style={styles.row}>
          <Badge label={`Gravador: ${recorder.status}`} tone={STATUS_TONE[recorder.status] ?? 'neutral'} />
          <ThemedText type="smallBold">{formatDuration(recorder.durationMs)}</ThemedText>
        </View>
        <Progress value={recorder.level} max={1} aria-label="Nível do microfone" />
        <View style={styles.row}>
          <Button size="sm" label="Gravar" disabled={!recorder.ready || active} onPress={recorder.start} />
          <Button
            size="sm"
            variant="secondary"
            label={recorder.status === 'paused' ? 'Retomar' : 'Pausar'}
            disabled={!active}
            onPress={recorder.status === 'paused' ? recorder.resume : recorder.pause}
          />
          <Button size="sm" variant="secondary" label="Parar" disabled={!active} onPress={() => void recorder.stop()} />
          <Button size="sm" variant="ghost" label="Descartar" disabled={!active} onPress={recorder.cancel} />
        </View>
        {recorder.recording ? (
          <View style={styles.row}>
            <Button
              size="sm"
              variant="secondary"
              label="Ouvir gravação"
              onPress={() => void audio.play(recorder.recording!.uri, { stopPrevious: true })}
            />
            <Button size="sm" variant="ghost" label="Parar áudio" onPress={audio.stop} />
          </View>
        ) : null}
        {mic.error ? (
          <ThemedText type="caption" style={styles.errorText}>
            {mic.error.message}
          </ThemedText>
        ) : null}
      </View>
    </PlaygroundFrame>
  );
}
