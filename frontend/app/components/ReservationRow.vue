<script setup lang="ts">
import { Button } from '~/components/ui/button';

defineProps<{
  /** Fecha y hora ya formateadas, p.ej. "Mar 19 may · 10:00 – 11:00". */
  label: string;
  /** Reserva futura: muestra el botón "Cancelar". Pasada: solo lectura. */
  cancelable: boolean;
}>();

const emit = defineEmits<{ cancel: [] }>();
</script>

<template>
  <div
    class="flex w-full items-center justify-between rounded-lg border px-4 py-3"
    :class="
      cancelable
        ? 'border-primary/40 bg-primary/10'
        : 'border-border/50 bg-muted/30'
    "
  >
    <span
      class="font-mono text-sm font-medium"
      :class="cancelable ? 'text-foreground' : 'text-muted-foreground'"
    >
      {{ label }}
    </span>
    <Button
      v-if="cancelable"
      variant="outline"
      size="sm"
      @click="emit('cancel')"
    >
      Cancelar
    </Button>
  </div>
</template>
