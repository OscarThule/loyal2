import { TextInput, StyleSheet, TextInputProps } from 'react-native';
import { useColorScheme } from '@/hooks/useColorScheme';

import React from 'react';
import { Colors } from '@/constants/Colors';


type ThemedTextInputProps = TextInputProps & {
  // You can add any additional custom props here if needed
};

export default function ThemedTextInput({
  placeholder,
  value,
  onChangeText,
  secureTextEntry = false,
  keyboardType = 'default',
  autoCapitalize = 'none',
  style,
  ...props
}: ThemedTextInputProps) {
  const colorScheme = useColorScheme();
  
  return (
    <TextInput
      style={[
        styles.input,
        { 
          color: Colors[colorScheme ?? 'light'].text,
          borderColor: Colors[colorScheme ?? 'light'].tabIconDefault,
          backgroundColor: Colors[colorScheme ?? 'light'].background,
        },
        style,
      ]}
      placeholder={placeholder}
      placeholderTextColor={Colors[colorScheme ?? 'light'].tabIconDefault}
      value={value}
      onChangeText={onChangeText}
      secureTextEntry={secureTextEntry}
      keyboardType={keyboardType}
      autoCapitalize={autoCapitalize}
      {...props} // Spread all remaining props
    />
  );
}

const styles = StyleSheet.create({
  input: {
    height: 50,
    marginVertical: 12,
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
  },
});