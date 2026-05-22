<script setup lang="ts">
import { computed } from 'vue';
import { Lock, Clock } from 'lucide-vue-next';
import type { SlotState } from '~/composables/useBookings';

const COOLDOWN_HINT =
  'Has tenido una reserva cercana. Espera 2 horas tras el fin de tu reserva.';

const props = defineProps<{
  /** Rango horario ya formateado, p.ej. "08:00 – 08:30". */
  time: string;
  state: SlotState;
  /** Texto secundario alternativo (por defecto se deriva del estado). */
  sub?: string;
}>();

const emit = defineEmits<{ reserve: [] }>();

const DEFAULT_SUB: Record<SlotState, string> = {
  libre: 'Disponible',
  'ocupado-mio': 'Tu reserva',
  'ocupado-otro': 'Ocupado',
  pasado: 'Pasado',
  cooldown: 'Bloqueado: cooldown 2h',
};

const subText = computed(() => props.sub ?? DEFAULT_SUB[props.state]);
const isFree = computed(() => props.state === 'libre');

const cardClass: Record<SlotState, string> = {
  libre: 'border-success/40 bg-background hover:bg-success/5',
  'ocupado-mio': 'border-primary/40 bg-primary/10',
  'ocupado-otro': 'border-border bg-muted',
  pasado: 'border-border/50 bg-muted/30',
  cooldown: 'border-warning/40 bg-warning/10',
};

const timeClass: Record<SlotState, string> = {
  libre: 'text-foreground',
  'ocupado-mio': 'text-foreground',
  'ocupado-otro': 'text-muted-foreground',
  pasado: 'text-muted-foreground opacity-60',
  cooldown: 'text-muted-foreground',
};
</script>

<template>
  <component
    :is="isFree ? 'button' : 'div'"
    :type="isFree ? 'button' : undefined"
    :title="state === 'cooldown' ? COOLDOWN_HINT : undefined"
    class="flex w-full items-center justify-between rounded-lg border px-4 py-3 text-left transition-colors"
    :class="[
      cardClass[state],
      isFree && 'outline-none focus-visible:ring-2 focus-visible:ring-ring',
    ]"
    @click="isFree && emit('reserve')"
  >
    <span class="flex flex-col">
      <span class="font-mono text-sm font-medium" :class="timeClass[state]">
        {{ time }}
      </span>
      <span class="text-xs text-muted-foreground">{{ subText }}</span>
    </span>

    <span
      v-if="isFree"
      class="rounded-md px-3 py-1.5 text-sm font-medium text-primary"
    >
      Reservar
    </span>
    <Lock
      v-else-if="state === 'ocupado-otro'"
      class="size-4 text-muted-foreground"
      aria-hidden="true"
    />
    <Clock
      v-else-if="state === 'cooldown'"
      class="size-4 text-warning"
      aria-hidden="true"
    />
  </component>
</template>
