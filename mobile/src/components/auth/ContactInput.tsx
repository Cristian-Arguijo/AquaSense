import React from 'react';
import { AuthField } from './AuthFrame';
export function ContactInput(props: { value: string; onChangeText: (value: string) => void; label?: string }) {
  const isEmail = props.value.includes('@');
  return <AuthField label={props.label ?? 'Correo o teléfono'} value={props.value} onChangeText={props.onChangeText} keyboardType={isEmail ? 'email-address' : 'phone-pad'} autoComplete={isEmail ? 'email' : 'tel'} textContentType={isEmail ? 'emailAddress' : 'telephoneNumber'} placeholder="correo@ejemplo.com o +504 9999-9999" />;
}
