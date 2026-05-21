import { describe, it, expect } from 'vitest';
import { mount, flushPromises } from '@vue/test-utils';
import ChangePasswordInitialForm from './ChangePasswordInitialForm.vue';

const fill = async (
  wrapper: ReturnType<typeof mount>,
  newPwd: string,
  confirmPwd: string,
) => {
  await wrapper.find('#new-password').setValue(newPwd);
  await wrapper.find('#confirm-password').setValue(confirmPwd);
  await flushPromises();
  await wrapper.find('form').trigger('submit.prevent');
  await flushPromises();
  await new Promise((r) => setTimeout(r, 0));
};

describe('ChangePasswordInitialForm', () => {
  it('renderiza dos inputs de password y el botón de submit', () => {
    const wrapper = mount(ChangePasswordInitialForm);
    expect(wrapper.find('#new-password').exists()).toBe(true);
    expect(wrapper.find('#confirm-password').exists()).toBe(true);
    expect(wrapper.find('button[type="submit"]').exists()).toBe(true);
  });

  it('emite submit con las credenciales cuando la contraseña cumple la policy y coincide', async () => {
    const wrapper = mount(ChangePasswordInitialForm);
    await fill(wrapper, 'SecurePwd1', 'SecurePwd1');
    expect(wrapper.emitted('submit')).toBeTruthy();
    expect(wrapper.emitted('submit')![0]).toEqual([
      { newPassword: 'SecurePwd1', confirmPassword: 'SecurePwd1' },
    ]);
  });

  it('no emite submit si la contraseña incumple la policy y muestra error inline', async () => {
    const wrapper = mount(ChangePasswordInitialForm);
    await fill(wrapper, 'short', 'short');
    expect(wrapper.emitted('submit')).toBeFalsy();
    expect(wrapper.text()).toMatch(/al menos 8 caracteres/i);
  });

  it('no emite submit si las contraseñas no coinciden', async () => {
    const wrapper = mount(ChangePasswordInitialForm);
    await fill(wrapper, 'SecurePwd1', 'Different2');
    expect(wrapper.emitted('submit')).toBeFalsy();
    expect(wrapper.text()).toMatch(/no coinciden/i);
  });

  it('muestra el mensaje del prop `error` en un alert', () => {
    const wrapper = mount(ChangePasswordInitialForm, {
      props: { error: 'Algo falló en el servidor.' },
    });
    expect(wrapper.text()).toContain('Algo falló en el servidor.');
  });

  it('deshabilita el botón y muestra texto de carga cuando loading=true', () => {
    const wrapper = mount(ChangePasswordInitialForm, { props: { loading: true } });
    const button = wrapper.find('button[type="submit"]');
    expect(button.attributes('disabled')).toBeDefined();
    expect(button.text()).toMatch(/cambiando/i);
  });
});
