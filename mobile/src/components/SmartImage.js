import React, { useEffect, useState } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { statusLabel } from '../eventDayStatus';
import { COLORS, SANS } from '../theme';

const ratioCache = new Map();

export default function SmartImage({
  uri,
  localSource = null,
  defaultRatio = 4 / 3,
  minRatio = 0.45,
  maxRatio = 2.6,
  resizeMode = 'cover',
  stampStatus = '',
  bordered = true,
  style,
}) {
  const cacheKey = localSource ? `local:${localSource}` : uri;
  const [ratio, setRatio] = useState(() => {
    if (localSource) {
      const resolved = Image.resolveAssetSource(localSource);
      if (resolved?.width && resolved?.height) {
        return Math.min(maxRatio, Math.max(minRatio, resolved.width / resolved.height));
      }
    }
    return (cacheKey && ratioCache.get(cacheKey)) || defaultRatio;
  });

  useEffect(() => {
    if (localSource) {
      const resolved = Image.resolveAssetSource(localSource);
      if (resolved?.width && resolved?.height) {
        setRatio(Math.min(maxRatio, Math.max(minRatio, resolved.width / resolved.height)));
      }
      return undefined;
    }
    if (!uri) return undefined;
    if (ratioCache.has(uri)) {
      setRatio(ratioCache.get(uri));
      return undefined;
    }
    let alive = true;
    Image.getSize(
      uri,
      (w, h) => {
        if (!alive || !w || !h) return;
        const clamped = Math.min(maxRatio, Math.max(minRatio, w / h));
        ratioCache.set(uri, clamped);
        setRatio(clamped);
      },
      () => {}
    );
    return () => {
      alive = false;
    };
  }, [uri, localSource, minRatio, maxRatio]);

  if (!uri && !localSource) return null;

  const stampText = statusLabel(stampStatus);

  return (
    <View style={[styles.wrap, bordered && styles.bordered, style]}>
      <Image
        source={
          localSource || {
            uri,
            headers: { 'ngrok-skip-browser-warning': '1' },
          }
        }
        style={[styles.img, { aspectRatio: ratio }]}
        resizeMode={resizeMode}
        onLoad={(e) => {
          if (localSource) return;
          const src = e?.nativeEvent?.source;
          if (src?.width && src?.height) {
            const clamped = Math.min(maxRatio, Math.max(minRatio, src.width / src.height));
            ratioCache.set(uri, clamped);
            if (Math.abs(clamped - ratio) > 0.02) {
              setRatio(clamped);
            }
          }
        }}
      />
      {stampText ? (
        <View pointerEvents="none" style={styles.stampOverlay}>
          <View
            style={[
              styles.stampBox,
              stampStatus === 'sospeso' ? styles.stampSospeso : styles.stampAnnullato,
            ]}
          >
            <Text style={styles.stampLabel}>{stampText.toUpperCase()}</Text>
          </View>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    width: '100%',
    overflow: 'hidden',
    backgroundColor: '#ffffff',
    position: 'relative',
  },
  bordered: {
    borderWidth: 1,
    borderColor: COLORS.rule,
  },
  img: {
    width: '100%',
  },
  stampOverlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(18, 16, 13, 0.16)',
  },
  stampBox: {
    borderWidth: 3,
    paddingHorizontal: 14,
    paddingVertical: 5,
    transform: [{ rotate: '-12deg' }],
    backgroundColor: 'rgba(255, 255, 255, 0.93)',
  },
  stampAnnullato: {
    borderColor: '#b42318',
  },
  stampSospeso: {
    borderColor: '#b54708',
  },
  stampLabel: {
    fontFamily: SANS,
    fontSize: 16,
    fontWeight: '900',
    letterSpacing: 2,
    color: '#9b1b20',
  },
});
