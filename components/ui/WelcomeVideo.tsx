import React from 'react';
import { StyleSheet, View, ViewStyle, StyleProp } from 'react-native';
import { useVideoPlayer, VideoView } from 'expo-video';
import { colors } from '@/constants/theme';

// The animated Sendy welcome character. Loops silently as a hero on the
// splash / auth screens.
const WELCOME_SOURCE = require('../../assets/welcome.mp4');

interface WelcomeVideoProps {
  size?: number;
  /** border radius; defaults to a circle (size / 2) */
  radius?: number;
  contentFit?: 'cover' | 'contain';
  backgroundColor?: string;
  style?: StyleProp<ViewStyle>;
}

export function WelcomeVideo({
  size = 160,
  radius,
  contentFit = 'cover',
  backgroundColor = colors.primaryLight,
  style,
}: WelcomeVideoProps) {
  const player = useVideoPlayer(WELCOME_SOURCE, (p) => {
    p.loop = true;
    p.muted = true;
    p.play();
  });

  const borderRadius = radius ?? size / 2;

  return (
    <View
      style={[{ width: size, height: size, borderRadius, overflow: 'hidden', backgroundColor }, style]}
      pointerEvents="none"
    >
      <VideoView
        player={player}
        style={StyleSheet.absoluteFill}
        contentFit={contentFit}
        nativeControls={false}
        allowsFullscreen={false}
        allowsPictureInPicture={false}
      />
    </View>
  );
}
