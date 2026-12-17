import React, { type ReactNode } from 'react'
import {
  ScrollView,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
  type ScrollViewProps,
} from 'react-native'
import {
  SafeAreaView,
  type Edge,
} from 'react-native-safe-area-context'

interface AppScreenProps {
  children: ReactNode
  scrollable?: boolean
  safeArea?: boolean
  edges?: Edge[]
  padding?: number
  backgroundColor?: string
  contentStyle?: StyleProp<ViewStyle>
  containerStyle?: StyleProp<ViewStyle>
  scrollViewProps?: Omit<ScrollViewProps, 'contentContainerStyle' | 'children'>
}

export default function AppScreen({
  children,
  scrollable = true,
  safeArea = true,
  edges = ['top', 'left', 'right'],
  padding = 20,
  backgroundColor = '#f7f5f2',
  contentStyle,
  containerStyle,
  scrollViewProps,
}: AppScreenProps) {
  const content = scrollable ? (
    <ScrollView
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      {...scrollViewProps}
      contentContainerStyle={[
        styles.scrollContent,
        {
          padding,
          backgroundColor,
          flexGrow: 1,
        },
        contentStyle,
      ]}
    >
      {children}
    </ScrollView>
  ) : (
    <View
      style={[
        styles.fixedContent,
        {
          padding,
          backgroundColor,
        },
        contentStyle,
      ]}
    >
      {children}
    </View>
  )

  if (!safeArea) {
    return (
      <View
        style={[
          styles.container,
          { backgroundColor },
          containerStyle,
        ]}
      >
        {content}
      </View>
    )
  }

  return (
    <SafeAreaView
      edges={edges}
      style={[
        styles.container,
        { backgroundColor },
        containerStyle,
      ]}
    >
      {content}
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },

  scrollContent: {
    flexGrow: 1,
    gap: 16,
  },

  fixedContent: {
    flex: 1,
    gap: 16,
  },
})
