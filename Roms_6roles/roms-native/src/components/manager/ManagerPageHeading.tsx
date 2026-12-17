
import React from 'react'
import {
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native'
import { Zap } from 'lucide-react-native'

type Props = {
  eyebrow?: string
  title: string
  description?: string
  actions?: React.ReactNode
}

const COLORS = {
  text: '#1a1714',
  muted: '#78716c',
  orange: '#ea580c',
}

export default function ManagerPageHeading({
  eyebrow,
  title,
  description,
  actions,
}: Props) {
  const { width } = useWindowDimensions()
  const isMobile = width < 600

  return (
    <View style={styles.container}>
      <View style={styles.content}>
        {eyebrow ? (
          <View style={styles.eyebrow}>
            <Zap size={14} color={COLORS.orange} />

            <Text style={styles.eyebrowText}>
              {eyebrow}
            </Text>
          </View>
        ) : null}

        <Text style={styles.title}>
          {title}
        </Text>

        {description ? (
          <Text style={styles.description}>
            {description}
          </Text>
        ) : null}
      </View>

      {actions ? (
        <View
          style={[
            styles.actions,
            isMobile && styles.actionsMobile,
          ]}
        >
          {actions}
        </View>
      ) : null}
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    gap: 16,
    marginBottom: 4,
  },

  content: {
    width: '100%',
    gap: 8,
  },

  eyebrow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },

  eyebrowText: {
    color: COLORS.orange,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.7,
    flexShrink: 1,
    lineHeight: 16,
  },

  title: {
    color: COLORS.text,
    fontSize: 27,
    fontWeight: '800',
    lineHeight: 35,
    flexShrink: 1,
  },

  description: {
    color: COLORS.muted,
    fontSize: 13,
    lineHeight: 21,
    maxWidth: 850,
  },

  actions: {
    width: '100%',
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 9,
  },

  actionsMobile: {
    alignItems: 'stretch',
  },
})
