import { describe, it, expect } from 'vitest';
import { mount } from '@vue/test-utils';
import TimeSlot from './TimeSlot.vue';

describe('TimeSlot', () => {
  it('muestra el rango horario', () => {
    const wrapper = mount(TimeSlot, {
      props: { time: '08:00 – 08:30', state: 'libre' },
    });
    expect(wrapper.text()).toContain('08:00 – 08:30');
  });

  it('estado libre se renderiza como botón con texto "Disponible" y "Reservar"', () => {
    const wrapper = mount(TimeSlot, {
      props: { time: '09:00 – 09:30', state: 'libre' },
    });
    expect(wrapper.element.tagName).toBe('BUTTON');
    expect(wrapper.text()).toContain('Disponible');
    expect(wrapper.text()).toContain('Reservar');
  });

  it('estado libre emite `reserve` al hacer click', async () => {
    const wrapper = mount(TimeSlot, {
      props: { time: '09:00 – 09:30', state: 'libre' },
    });
    await wrapper.trigger('click');
    expect(wrapper.emitted('reserve')).toHaveLength(1);
  });

  it('estado ocupado-mio muestra "Tu reserva" y no es un botón', () => {
    const wrapper = mount(TimeSlot, {
      props: { time: '10:00 – 10:30', state: 'ocupado-mio' },
    });
    expect(wrapper.element.tagName).toBe('DIV');
    expect(wrapper.text()).toContain('Tu reserva');
  });

  it('estado ocupado-otro muestra "Ocupado" y no emite al hacer click', async () => {
    const wrapper = mount(TimeSlot, {
      props: { time: '11:00 – 11:30', state: 'ocupado-otro' },
    });
    expect(wrapper.text()).toContain('Ocupado');
    await wrapper.trigger('click');
    expect(wrapper.emitted('reserve')).toBeFalsy();
  });

  it('estado pasado muestra "Pasado" y no emite al hacer click', async () => {
    const wrapper = mount(TimeSlot, {
      props: { time: '08:00 – 08:30', state: 'pasado' },
    });
    expect(wrapper.text()).toContain('Pasado');
    await wrapper.trigger('click');
    expect(wrapper.emitted('reserve')).toBeFalsy();
  });

  it('estado cooldown muestra "Bloqueado: cooldown 2h" y no es un botón', () => {
    const wrapper = mount(TimeSlot, {
      props: { time: '11:00 – 11:30', state: 'cooldown' },
    });
    expect(wrapper.element.tagName).toBe('DIV');
    expect(wrapper.text()).toContain('Bloqueado: cooldown 2h');
  });

  it('el prop `sub` sobreescribe el texto secundario por defecto', () => {
    const wrapper = mount(TimeSlot, {
      props: { time: '08:00 – 08:30', state: 'libre', sub: 'Texto custom' },
    });
    expect(wrapper.text()).toContain('Texto custom');
    expect(wrapper.text()).not.toContain('Disponible');
  });
});
