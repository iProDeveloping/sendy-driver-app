import React, { useRef, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Input } from '@/components/ui/Input';
import {
  fetchPlacePredictions,
  fetchPlaceDetails,
  newSessionToken,
  PlacePrediction,
} from '@/lib/api/places';
import { colors, spacing, radius, fontSize, fonts } from '@/constants/theme';

interface Props {
  label?: string;
  placeholder?: string;
  value: string;
  leftIcon?: keyof typeof Ionicons.glyphMap;
  onChangeText: (text: string) => void;
  onSelect: (place: { address: string; lat?: number; lng?: number }) => void;
}

export function AddressAutocomplete({ label, placeholder, value, leftIcon, onChangeText, onSelect }: Props) {
  const [predictions, setPredictions] = useState<PlacePrediction[]>([]);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const tokenRef = useRef(newSessionToken());
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const handleChange = (text: string) => {
    onChangeText(text);
    setOpen(true);
    if (timer.current) clearTimeout(timer.current);
    if (text.trim().length < 3) {
      setPredictions([]);
      return;
    }
    setLoading(true);
    timer.current = setTimeout(async () => {
      const preds = await fetchPlacePredictions(text, tokenRef.current);
      setPredictions(preds);
      setLoading(false);
    }, 300);
  };

  const handleSelect = async (p: PlacePrediction) => {
    setOpen(false);
    setPredictions([]);
    const details = await fetchPlaceDetails(p.place_id, tokenRef.current);
    tokenRef.current = newSessionToken(); // start a new billing session
    onSelect({
      address: details?.address ?? p.description,
      lat: details?.lat,
      lng: details?.lng,
    });
  };

  return (
    <View style={styles.wrap}>
      <Input
        label={label}
        placeholder={placeholder}
        value={value}
        onChangeText={handleChange}
        leftIcon={leftIcon}
        autoCapitalize="none"
        autoCorrect={false}
      />
      {open && (loading || predictions.length > 0) && (
        <View style={styles.dropdown}>
          {loading && predictions.length === 0 ? (
            <View style={styles.loadingRow}>
              <ActivityIndicator size="small" color={colors.primary} />
              <Text style={styles.loadingText}>Searching addresses…</Text>
            </View>
          ) : (
            predictions.map((p) => (
              <TouchableOpacity key={p.place_id} style={styles.row} onPress={() => handleSelect(p)} activeOpacity={0.7}>
                <Ionicons name="location-outline" size={16} color={colors.primary} />
                <Text style={styles.rowText} numberOfLines={2}>{p.description}</Text>
              </TouchableOpacity>
            ))
          )}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'relative', zIndex: 10 },
  dropdown: {
    marginTop: -spacing.sm,
    marginBottom: spacing.md,
    backgroundColor: colors.white,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  loadingRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, padding: spacing.md },
  loadingText: { fontSize: fontSize.sm, fontFamily: fonts.body, color: colors.textSecondary },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.md,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
  rowText: { flex: 1, fontSize: fontSize.sm, fontFamily: fonts.body, color: colors.text },
});
