import { describe, it, expect } from 'vitest';
import { mount } from '@vue/test-utils';
import ReservationRow from './ReservationRow.vue';

describe('ReservationRow', () => {
  it('muestra la etiqueta de fecha y hora', () => {
    const wrapper = mount(ReservationRow, {
      props: { label: 'Mar 19 may · 10:00 – 11:00', cancelable: true },
    });
    expect(wrapper.text()).toContain('Mar 19 may · 10:00 – 11:00');
  });

  it('reserva futura muestra el botón "Cancelar"', () => {
    const wrapper = mount(ReservationRow, {
      props: { label: 'Mar 19 may · 10:00 – 11:00', cancelable: true },
    });
    expect(wrapper.find('button').exists()).toBe(true);
    expect(wrapper.text()).toContain('Cancelar');
  });

  it('reserva futura emite `cancel` al pulsar el botón', async () => {
    const wrapper = mount(ReservationRow, {
      props: { label: 'Mar 19 may · 10:00 – 11:00', cancelable: true },
    });
    await wrapper.get('button').trigger('click');
    expect(wrapper.emitted('cancel')).toHaveLength(1);
  });

  it('reserva pasada no muestra el botón "Cancelar"', () => {
    const wrapper = mount(ReservationRow, {
      props: { label: 'Lun 11 may · 11:00 – 11:30', cancelable: false },
    });
    expect(wrapper.find('button').exists()).toBe(false);
    expect(wrapper.text()).not.toContain('Cancelar');
  });
});
