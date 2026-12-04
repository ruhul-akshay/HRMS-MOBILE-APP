import type * as React from 'react';

interface ComponentShim {
  render(): React.ReactNode;
  context: any;
  setState(state: any, callback?: () => void): void;
  forceUpdate(callback?: () => void): void;
  props: any;
  state: any;
  refs: any;
}

declare module 'react-native' {
  interface View extends ComponentShim {}
  interface Text extends ComponentShim {}
  interface TextInput extends ComponentShim {}
  interface Image extends ComponentShim {}
  interface ImageBackground extends ComponentShim {}
  interface ScrollView extends ComponentShim {}
  interface FlatList<ItemT = any> extends ComponentShim {}
  interface SectionList<ItemT = any, SectionT = any> extends ComponentShim {}
  interface ActivityIndicator extends ComponentShim {}
  interface TouchableOpacity extends ComponentShim {}
  interface TouchableHighlight extends ComponentShim {}
  interface TouchableWithoutFeedback extends ComponentShim {}
  interface PressableStateCallbackType {}
  interface Modal extends ComponentShim {}
  interface Switch extends ComponentShim {}
  interface StatusBar extends ComponentShim {}
  interface KeyboardAvoidingView extends ComponentShim {}
  interface SafeAreaView extends ComponentShim {}
  interface RefreshControl extends ComponentShim {}
  interface InputAccessoryView extends ComponentShim {}
}
