import { describe, it, expect } from 'vitest';
import { mount, flushPromises } from '@vue/test-utils';
import LoginForm from './LoginForm.vue';

const fillAndSubmit = async (wrapper: ReturnType<typeof mount>, email: string, password: string) => {
  await wrapper.find('input[type="email"]').setValue(email);
  await wrapper.find('input[type="password"]').setValue(password);
  await flushPromises();
  await wrapper.find('form').trigger('submit.prevent');
  await flushPromises();
  await new Promise((r) => setTimeout(r, 0));
};

describe('LoginForm', () => {
  it('renderiza email, password y botón de submit', () => {
    const wrapper = mount(LoginForm);
    expect(wrapper.find('input[type="email"]').exists()).toBe(true);
    expect(wrapper.find('input[type="password"]').exists()).toBe(true);
    expect(wrapper.find('button[type="submit"]').exists()).toBe(true);
  });

  it('emite submit con credenciales cuando el form es válido', async () => {
    const wrapper = mount(LoginForm);
    await fillAndSubmit(wrapper, 'maria@coworking.com', 'secret-pass');
    expect(wrapper.emitted('submit')).toBeTruthy();
    expect(wrapper.emitted('submit')![0]).toEqual([
      { email: 'maria@coworking.com', password: 'secret-pass' },
    ]);
  });

  it('no emite submit cuando el email es inválido y muestra error', async () => {
    const wrapper = mount(LoginForm);
    await fillAndSubmit(wrapper, 'no-es-email', 'secret-pass');
    expect(wrapper.emitted('submit')).toBeFalsy();
    expect(wrapper.text()).toMatch(/email/i);
  });

  it('no emite submit cuando falta la contraseña', async () => {
    const wrapper = mount(LoginForm);
    await fillAndSubmit(wrapper, 'maria@coworking.com', '');
    expect(wrapper.emitted('submit')).toBeFalsy();
    expect(wrapper.text()).toMatch(/contraseña/i);
  });

  it('muestra el mensaje del prop `error` en un alert', () => {
    const wrapper = mount(LoginForm, {
      props: { error: 'Email o contraseña incorrectos' },
    });
    expect(wrapper.text()).toContain('Email o contraseña incorrectos');
  });

  it('deshabilita el botón y muestra texto de carga cuando loading=true', () => {
    const wrapper = mount(LoginForm, { props: { loading: true } });
    const button = wrapper.find('button[type="submit"]');
    expect(button.attributes('disabled')).toBeDefined();
    expect(button.text()).toMatch(/iniciando/i);
  });
});
