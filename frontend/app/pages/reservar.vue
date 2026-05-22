<script setup lang="ts">
import { ref, computed } from 'vue';
import { ChevronLeft, ChevronRight, CalendarOff } from 'lucide-vue-next';
import { toast } from 'vue-sonner';
import TimeSlot from '~/components/TimeSlot.vue';
import ReserveDialog from '~/components/ReserveDialog.vue';
import { Button } from '~/components/ui/button';
import { useBookings, type DaySlot } from '~/composables/useBookings';
import {
  todayInCanary,
  shiftDay,
  nextWeekday,
  formatDayHeading,
  formatTime,
  formatSlotRange,
} from '~/utils/booking-time';
import { extractMessage, type ApiError } from '~/utils/api-error';

const { getDay, create } = useBookings();

const today = todayInCanary();
const date = ref(today);

const { data: day, pending, refresh } = await useAsyncData(
  'bookings-day',
  () => getDay(date.value),
  { watch: [date] },
);

const heading = computed(() => formatDayHeading(date.value));
const isToday = computed(() => date.value === today);

const slots = computed<DaySlot[]>(() =>
  day.value && !day.value.closed ? day.value.slots : [],
);
const closedSuffix = computed(() => {
  if (!day.value || !day.value.closed) return null;
  return day.value.reason === 'holiday' ? '(festivo)' : '(fin de semana)';
});

function goPrev() {
  date.value = shiftDay(date.value, -1);
}
function goNext() {
  date.value = shiftDay(date.value, 1);
}
function goToday() {
  date.value = today;
}
function goNextOpen() {
  date.value = nextWeekday(date.value);
}

/* ---- Reservar ---- */
const selectedIndex = ref<number | null>(null);
const creating = ref(false);

const selectedSlot = computed<DaySlot | null>(() =>
  selectedIndex.value === null ? null : slots.value[selectedIndex.value] ?? null,
);

const dialogOpen = computed({
  get: () => selectedSlot.value !== null,
  set: (open: boolean) => {
    if (!open) selectedIndex.value = null;
  },
});

// 60 min cabe solo si el slot siguiente existe y está libre.
const canBook60 = computed(() => {
  if (selectedIndex.value === null) return false;
  return slots.value[selectedIndex.value + 1]?.state === 'libre';
});

function openReserve(index: number) {
  selectedIndex.value = index;
}

async function confirmReserve(duration: 30 | 60) {
  const index = selectedIndex.value;
  const slot = selectedSlot.value;
  if (index === null || !slot || !day.value || day.value.closed) return;

  const activeDay = day.value; // narrowed: día abierto con slots
  const startsAt = slot.startsAt;
  // El slot (y el siguiente, si son 60 min) afectados por la reserva.
  const affected = duration === 60 ? [index, index + 1] : [index];
  const previous = affected.map((i) => activeDay.slots[i]?.state);

  creating.value = true;
  // Optimistic update: los slots afectados pasan a "Tu reserva" al instante.
  for (const i of affected) {
    const s = activeDay.slots[i];
    if (s) s.state = 'ocupado-mio';
  }
  selectedIndex.value = null;

  try {
    await create({ startsAt, duration });
    toast.success(
      `Reserva confirmada para el ${formatDayHeading(date.value)} a las ${formatTime(startsAt)}.`,
    );
  } catch (err) {
    // Revierte el optimistic update; el refresh del finally resincroniza.
    affected.forEach((i, j) => {
      const s = activeDay.slots[i];
      if (s && previous[j]) s.state = previous[j]!;
    });
    const code = (err as ApiError).data?.code;
    const message = extractMessage(err, 'No se pudo crear la reserva.');
    if (code === 'COOLDOWN_ACTIVE') {
      toast.warning(message);
    } else if (code === 'SLOT_TAKEN') {
      // Carrera perdida: otro usuario reservó primero — refresh ya viene en finally.
      toast.warning('Otro usuario ha reservado este slot. Hemos refrescado la disponibilidad.');
    } else {
      toast.error(message);
    }
  } finally {
    // Reconcilia con el servidor: confirma la reserva y refleja los slots que
    // pasan a cooldown, o revierte si el create falló.
    await refresh();
    creating.value = false;
  }
}
</script>

<template>
  <div>
    <div class="border-b border-border bg-background">
      <div class="mx-auto flex h-12 max-w-2xl items-center justify-between px-4">
        <div class="flex items-center gap-1">
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label="Día anterior"
            @click="goPrev"
          >
            <ChevronLeft />
          </Button>
          <span class="min-w-40 text-center text-sm font-medium">
            {{ heading }}
          </span>
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label="Día siguiente"
            @click="goNext"
          >
            <ChevronRight />
          </Button>
        </div>
        <Button v-if="!isToday" variant="outline" size="sm" @click="goToday">
          Hoy
        </Button>
      </div>
    </div>

    <main class="mx-auto max-w-2xl px-4 py-4">
      <div v-if="pending" class="grid gap-2 sm:grid-cols-2">
        <div
          v-for="n in 8"
          :key="n"
          class="h-16 animate-pulse rounded-lg border border-border bg-muted/40"
        />
      </div>

      <div
        v-else-if="closedSuffix"
        class="flex flex-col items-center px-6 py-16 text-center"
      >
        <CalendarOff class="size-12 text-muted-foreground" aria-hidden="true" />
        <h2 class="mt-4 text-base font-semibold">
          El coworking está cerrado este día {{ closedSuffix }}
        </h2>
        <p class="mt-1 text-sm text-muted-foreground">
          Elige otro día para ver la disponibilidad de la sala.
        </p>
        <Button variant="outline" size="sm" class="mt-5" @click="goNextOpen">
          Ver siguiente día disponible
        </Button>
      </div>

      <div v-else class="grid gap-2 sm:grid-cols-2">
        <TimeSlot
          v-for="(slot, index) in slots"
          :key="slot.startsAt"
          :time="formatSlotRange(slot.startsAt, slot.endsAt)"
          :state="slot.state"
          @reserve="openReserve(index)"
        />
      </div>
    </main>

    <ReserveDialog
      v-model:open="dialogOpen"
      :day-heading="heading"
      :slot-time="selectedSlot ? formatTime(selectedSlot.startsAt) : ''"
      :can-book60="canBook60"
      :loading="creating"
      @confirm="confirmReserve"
    />
  </div>
</template>
