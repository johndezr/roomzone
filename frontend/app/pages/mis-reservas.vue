<script setup lang="ts">
import { ref, computed } from 'vue';
import { CalendarOff } from 'lucide-vue-next';
import { toast } from 'vue-sonner';
import ReservationRow from '~/components/ReservationRow.vue';
import CancelDialog from '~/components/CancelDialog.vue';
import { Button } from '~/components/ui/button';
import { useBookings, type MyBooking } from '~/composables/useBookings';
import {
  formatCompactDate,
  formatLongDate,
  formatSlotRange,
} from '~/utils/booking-time';
import { extractMessage } from '~/utils/api-error';

const { listMine, cancel } = useBookings();

const { data, pending } = await useAsyncData('my-bookings', () => listMine());

const upcoming = computed(() => data.value?.upcoming ?? []);
const past = computed(() => data.value?.past ?? []);
const isEmpty = computed(
  () => upcoming.value.length === 0 && past.value.length === 0,
);

function rowLabel(b: MyBooking): string {
  return `${formatCompactDate(b.startsAt)} · ${formatSlotRange(b.startsAt, b.endsAt)}`;
}
function dialogLabel(b: MyBooking): string {
  return `${formatLongDate(b.startsAt)}, ${formatSlotRange(b.startsAt, b.endsAt)}`;
}
function countLabel(n: number): string {
  return n === 1 ? '1 reserva' : `${n} reservas`;
}

/* ---- Cancelar ---- */
const toCancel = ref<MyBooking | null>(null);
const cancelling = ref(false);

const dialogOpen = computed({
  get: () => toCancel.value !== null,
  set: (open: boolean) => {
    if (!open) toCancel.value = null;
  },
});

function askCancel(b: MyBooking) {
  toCancel.value = b;
}

async function confirmCancel() {
  const booking = toCancel.value;
  if (!booking || !data.value) return;

  const list = data.value.upcoming;
  const index = list.findIndex((b) => b.id === booking.id);
  if (index === -1) return;

  cancelling.value = true;
  // Optimistic remove: la reserva desaparece de la lista al instante.
  const [removed] = list.splice(index, 1);
  toCancel.value = null;

  try {
    await cancel(booking.id);
    toast.success('Reserva cancelada.');
  } catch (err) {
    // Revierte el optimistic remove en su posición original.
    list.splice(index, 0, removed!);
    toast.error(extractMessage(err, 'No se pudo cancelar la reserva.'));
  } finally {
    cancelling.value = false;
  }
}
</script>

<template>
  <main class="mx-auto max-w-2xl px-4 py-6">
    <h1 class="text-xl font-semibold tracking-tight">Mis reservas</h1>

    <div v-if="pending" class="mt-6 grid gap-2">
      <div
        v-for="n in 3"
        :key="n"
        class="h-14 animate-pulse rounded-lg border border-border bg-muted/40"
      />
    </div>

    <div
      v-else-if="isEmpty"
      class="mt-6 flex flex-col items-center rounded-xl border border-dashed border-border px-6 py-12 text-center"
    >
      <CalendarOff class="size-12 text-muted-foreground" aria-hidden="true" />
      <h2 class="mt-4 text-base font-semibold">Aún no tienes reservas</h2>
      <p class="mt-1 text-sm text-muted-foreground">
        Cuando reserves un slot lo verás aquí.
      </p>
      <Button class="mt-5" @click="navigateTo('/reservar')">
        Reservar la sala
      </Button>
    </div>

    <template v-else>
      <section v-if="upcoming.length" class="mt-6">
        <div class="flex items-baseline justify-between">
          <h2 class="text-sm font-semibold">Próximas</h2>
          <span class="text-xs text-muted-foreground">
            {{ countLabel(upcoming.length) }}
          </span>
        </div>
        <div class="mt-2.5 grid gap-2">
          <ReservationRow
            v-for="b in upcoming"
            :key="b.id"
            :label="rowLabel(b)"
            cancelable
            @cancel="askCancel(b)"
          />
        </div>
      </section>

      <section v-if="past.length" class="mt-7">
        <div class="flex items-baseline justify-between">
          <h2 class="text-sm font-semibold">Pasadas (últimos 7 días)</h2>
          <span class="text-xs text-muted-foreground">
            {{ countLabel(past.length) }}
          </span>
        </div>
        <div class="mt-2.5 grid gap-2">
          <ReservationRow
            v-for="b in past"
            :key="b.id"
            :label="rowLabel(b)"
            :cancelable="false"
          />
        </div>
      </section>
    </template>
  </main>

  <CancelDialog
    v-model:open="dialogOpen"
    :booking-label="toCancel ? dialogLabel(toCancel) : ''"
    :loading="cancelling"
    @confirm="confirmCancel"
  />
</template>
