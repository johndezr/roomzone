<script setup lang="ts">
import { ref, watch } from 'vue';
import {
  DialogRoot,
  DialogPortal,
  DialogOverlay,
  DialogContent,
  DialogTitle,
  DialogDescription,
} from 'reka-ui';
import { Button } from '~/components/ui/button';

const props = defineProps<{
  open: boolean;
  /** Cabecera del día, p.ej. "Lunes 18 mayo". */
  dayHeading: string;
  /** Hora de inicio del slot, p.ej. "08:00". */
  slotTime: string;
  /** Si el siguiente tramo está libre y cabe una reserva de 60 min. */
  canBook60: boolean;
  loading?: boolean;
}>();

const emit = defineEmits<{
  'update:open': [boolean];
  confirm: [duration: 30 | 60];
}>();

const duration = ref<30 | 60>(30);

// Cada apertura empieza limpia en 30 min.
watch(
  () => props.open,
  (isOpen) => {
    if (isOpen) duration.value = 30;
  },
);

// Si 60 min deja de caber con el sheet abierto, volvemos a 30.
watch(
  () => props.canBook60,
  (can) => {
    if (!can && duration.value === 60) duration.value = 30;
  },
);

function close() {
  emit('update:open', false);
}
</script>

<template>
  <DialogRoot :open="open" @update:open="emit('update:open', $event)">
    <DialogPortal>
      <DialogOverlay
        class="fixed inset-0 z-40 bg-black/45 data-[state=open]:animate-in data-[state=open]:fade-in"
      />
      <DialogContent
        class="fixed inset-x-0 bottom-0 z-50 rounded-t-2xl border-t border-border bg-background p-6 shadow-xl focus:outline-none data-[state=open]:animate-in data-[state=open]:slide-in-from-bottom sm:inset-x-auto sm:bottom-auto sm:left-1/2 sm:top-1/2 sm:w-full sm:max-w-sm sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-2xl sm:border"
      >
        <div
          class="mx-auto mb-4 h-1 w-9 rounded-full bg-border sm:hidden"
          aria-hidden="true"
        />

        <DialogTitle class="text-lg font-semibold tracking-tight">
          Reservar slot
        </DialogTitle>
        <DialogDescription class="mt-1 font-mono text-sm text-muted-foreground">
          {{ dayHeading }} · {{ slotTime }}
        </DialogDescription>

        <div class="mt-5">
          <p class="mb-2 text-sm font-medium">Duración</p>
          <div class="grid grid-cols-2 gap-2">
            <button
              type="button"
              class="h-10 rounded-md border text-sm font-medium transition-colors"
              :class="
                duration === 30
                  ? 'border-primary bg-primary/10 text-primary'
                  : 'border-input bg-background hover:bg-accent'
              "
              :aria-pressed="duration === 30"
              @click="duration = 30"
            >
              30 min
            </button>
            <button
              type="button"
              class="h-10 rounded-md border text-sm font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50"
              :class="
                duration === 60
                  ? 'border-primary bg-primary/10 text-primary'
                  : 'border-input bg-background hover:bg-accent'
              "
              :disabled="!canBook60"
              :aria-pressed="duration === 60"
              @click="duration = 60"
            >
              60 min
            </button>
          </div>
          <p v-if="!canBook60" class="mt-2 text-xs text-muted-foreground">
            60 min no disponible: el siguiente tramo no está libre o supera el
            horario de cierre.
          </p>
        </div>

        <div class="mt-6 flex flex-col gap-2">
          <Button
            size="lg"
            :disabled="loading"
            @click="emit('confirm', duration)"
          >
            {{ loading ? 'Reservando…' : 'Confirmar reserva' }}
          </Button>
          <Button size="lg" variant="ghost" :disabled="loading" @click="close">
            Cancelar
          </Button>
        </div>
      </DialogContent>
    </DialogPortal>
  </DialogRoot>
</template>
