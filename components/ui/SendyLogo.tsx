import React from 'react';
import { Image, ImageStyle, StyleProp } from 'react-native';

// The real Sendy brand logo (from assets), for headers / branded surfaces.
const LOGO_SOURCE = require('../../assets/sendy-logo.jpg');

interface SendyLogoProps {
  width?: number;
  height?: number;
  style?: StyleProp<ImageStyle>;
}

export function SendyLogo({ width = 140, height = 44, style }: SendyLogoProps) {
  return (
    <Image
      source={LOGO_SOURCE}
      style={[{ width, height }, style]}
      resizeMode="contain"
      accessibilityLabel="Sendy"
    />
  );
}
