
import React, { type ReactNode } from 'react'
import {
  View,
  Text,
  StyleSheet,
  useWindowDimensions,
} from 'react-native'

interface ManagerPageHeadingProps {
  eyebrow?: string
  title: string
  description: string
  actions?: ReactNode
}

export default function ManagerPageHeading({
  eyebrow,
  title,
  description,
  actions,
}: ManagerPageHeadingProps) {
  const { width } = useWindowDimensions()
  const isMobile = width < 640

  return (
    <View
      style={[
        styles.container,
        isMobile && styles.containerMobile,
      ]}
    >
      <View
        style={[
          styles.content,
          isMobile && styles.contentMobile,
        ]}
      >
        {!!eyebrow && (
          <Text style={styles.eyebrow}>
            {eyebrow}
          </Text>
        )}

        <Text style={styles.title}>
          {title}
        </Text>

        <Text style={styles.description}>
          {description}
        </Text>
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
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 20,
    marginBottom: 24,
  },

  containerMobile: {
    flexDirection: 'column',
    alignItems: 'stretch',
    gap: 14,
    marginBottom: 20,
  },

  content: {
    flex: 1,
    minWidth: 220,
    gap: 0,
  },

  contentMobile: {
    width: '100%',
    minWidth: 0,
    flex: 0,
  },

  eyebrow: {
    color: '#ea580c',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.1,
    textTransform: 'uppercase',
    marginBottom: 7,
  },

  title: {
    color: '#1c1917',
    fontSize: 26,
    fontWeight: '800',
    lineHeight: 34,
    letterSpacing: -0.6,
    flexShrink: 1,
  },

  description: {
    color: '#78716c',
    fontSize: 13,
    fontWeight: '400',
    lineHeight: 21,
    marginTop: 7,
    maxWidth: 680,
  },

  actions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 8,
    flexShrink: 0,
  },

  actionsMobile: {
    width: '100%',
    justifyContent: 'flex-start',
    alignSelf: 'stretch',
  },
})
