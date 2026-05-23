<script setup lang="ts">
import { ref, computed } from 'vue';
import { ChevronLeft, ChevronRight } from 'lucide-vue-next';
import { toast } from 'vue-sonner';
import { Button } from '~/components/ui/button';

const { getClosures, createClosure, deleteClosure } = useAdmin();

// Current month as YYYY-MM
const now = new Date();
const currentMonth = ref(
  `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`,
);

const monthLabel = computed(() => {
  const [y, m] = currentMonth.value.split('-').map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString('es-ES', { month: 'long', year: 'numeric' });
});

function prevMonth() {
  const [y, m] = currentMonth.value.split('-').map(Number);
  const d = new Date(y, m - 2, 1);
  currentMonth.value = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}
function nextMonth() {
  const [y, m] = currentMonth.value.split('-').map(Number);
  const d = new Date(y, m, 1);
  currentMonth.value = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

const { data: closures, refresh } = await useAsyncData(
  'admin-closures',
  () => getClosures(currentMonth.value),
  { watch: [currentMonth] },
);

type ClosureType = 'weekend' | 'holiday' | 'custom';
const closureMap = computed<Map<string, ClosureType>>(() => {
  const m = new Map<string, ClosureType>();
  for (const c of closures.value ?? []) m.set(c.date, c.type);
  return m;
});

// Calendar grid
const calendarDays = computed(() => {
  const [y, mo] = currentMonth.value.split('-').map(Number);
  const firstDay = new Date(y, mo - 1, 1);
  const lastDay = new Date(y, mo, 0);
  // Start week on Monday (0=Mon..6=Sun)
  const startOffset = (firstDay.getDay() + 6) % 7;
  const days: (string | null)[] = Array(startOffset).fill(null);
  for (let d = 1; d <= lastDay.getDate(); d++) {
    const date = `${y}-${String(mo).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    days.push(date);
  }
  return days;
});

const todayStr = computed(() => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
});

const selected = ref<string | null>(null);

const selectedType = computed<ClosureType | 'open' | null>(() => {
  if (!selected.value) return null;
  return (closureMap.value.get(selected.value) as ClosureType) ?? 'open';
});

const canEdit = computed(() => {
  if (!selected.value || !selectedType.value) return false;
  if (selected.value < todayStr.value) return false;
  return selectedType.value === 'open' || selectedType.value === 'custom';
});

function selectDay(date: string | null) {
  if (!date) return;
  const type = closureMap.value.get(date) ?? 'open';
  if (type === 'holiday' || type === 'weekend') return;
  if (date < todayStr.value) return;
  selected.value = selected.value === date ? null : date;
}

const actioning = ref(false);

async function markClosed() {
  if (!selected.value) return;
  actioning.value = true;
  try {
    await createClosure(selected.value);
    await refresh();
    toast.success('Día marcado como cerrado.');
    selected.value = null;
  } catch (err: unknown) {
    const msg = (err as { data?: { message?: string } }).data?.message ?? 'No se pudo marcar el día.';
    toast.error(msg);
  } finally {
    actioning.value = false;
  }
}

async function removeClosure() {
  if (!selected.value) return;
  actioning.value = true;
  try {
    await deleteClosure(selected.value);
    await refresh();
    toast.success('Cierre eliminado.');
    selected.value = null;
  } catch (err: unknown) {
    const msg = (err as { data?: { message?: string } }).data?.message ?? 'No se pudo eliminar el cierre.';
    toast.error(msg);
  } finally {
    actioning.value = false;
  }
}

function dayClass(date: string): string {
  const type = closureMap.value.get(date) ?? 'open';
  const isPast = date < todayStr.value;
  const isSel = selected.value === date;
  if (isSel) return 'bg-primary text-primary-foreground rounded-full';
  if (type === 'holiday') return 'text-destructive font-bold cursor-default';
  if (type === 'weekend') return 'text-muted-foreground/50 cursor-default';
  if (type === 'custom') return 'text-amber-700 dark:text-amber-400 font-semibold cursor-pointer';
  if (isPast) return 'text-muted-foreground/60 cursor-default';
  return 'hover:bg-muted cursor-pointer rounded-full';
}
</script>

<template>
  <main class="mx-auto max-w-xl px-4 py-6">
    <h1 class="mb-1 text-xl font-semibold">Cierres</h1>
    <p class="mb-5 text-sm text-muted-foreground">Festivos oficiales (Tenerife) y cierres extra del coworking.</p>

    <!-- Calendario -->
    <div class="rounded-xl border border-border bg-card p-4">
      <!-- Nav mes -->
      <div class="mb-3 flex items-center justify-between">
        <button
          type="button"
          class="flex size-8 items-center justify-center rounded-md hover:bg-muted"
          aria-label="Mes anterior"
          @click="prevMonth"
        >
          <ChevronLeft class="size-4" />
        </button>
        <span class="text-sm font-semibold capitalize">{{ monthLabel }}</span>
        <button
          type="button"
          class="flex size-8 items-center justify-center rounded-md hover:bg-muted"
          aria-label="Mes siguiente"
          @click="nextMonth"
        >
          <ChevronRight class="size-4" />
        </button>
      </div>

      <!-- Headers días semana -->
      <div class="mb-1 grid grid-cols-7 text-center">
        <span v-for="d in ['L','M','X','J','V','S','D']" :key="d" class="text-xs font-medium uppercase text-muted-foreground py-1">{{ d }}</span>
      </div>

      <!-- Grid días -->
      <div class="grid grid-cols-7 text-center gap-y-1">
        <div
          v-for="(date, i) in calendarDays"
          :key="i"
          class="flex flex-col items-center py-0.5"
        >
          <template v-if="date">
            <button
              type="button"
              class="relative flex size-8 items-center justify-center text-sm transition-colors"
              :class="dayClass(date)"
              @click="selectDay(date)"
            >
              {{ Number(date.split('-')[2]) }}
              <!-- Indicadores -->
              <span
                v-if="(closureMap.get(date) === 'holiday') && selected !== date"
                class="absolute bottom-0.5 left-1/2 -translate-x-1/2 size-1 rounded-full bg-destructive"
              />
              <span
                v-if="closureMap.get(date) === 'custom' && selected !== date"
                class="absolute bottom-0.5 left-1/2 -translate-x-1/2 size-1 rounded-full border border-amber-500"
              />
            </button>
          </template>
        </div>
      </div>

      <!-- Leyenda -->
      <div class="mt-3 flex flex-wrap gap-4 border-t border-border pt-3">
        <div class="flex items-center gap-1.5 text-xs text-muted-foreground">
          <span class="inline-block size-2 rounded-full bg-destructive" />
          Festivo oficial
        </div>
        <div class="flex items-center gap-1.5 text-xs text-muted-foreground">
          <span class="inline-block size-2 rounded-full border border-amber-500" />
          Cierre custom
        </div>
        <div class="flex items-center gap-1.5 text-xs text-muted-foreground">
          <span class="inline-block size-1.5 rounded-full bg-muted-foreground/40" />
          Fin de semana
        </div>
      </div>
    </div>

    <!-- Acción para día seleccionado -->
    <div v-if="selected && canEdit" class="mt-4 rounded-xl border border-border bg-card p-4">
      <p class="mb-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Marcado</p>
      <p class="mb-3 text-lg font-medium">{{ new Date(selected + 'T12:00:00').toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' }) }}</p>
      <Button
        v-if="selectedType === 'open'"
        variant="destructive"
        class="w-full"
        :disabled="actioning"
        @click="markClosed"
      >
        {{ actioning ? 'Marcando…' : 'Marcar como cerrado' }}
      </Button>
      <Button
        v-else-if="selectedType === 'custom'"
        variant="outline"
        class="w-full"
        :disabled="actioning"
        @click="removeClosure"
      >
        {{ actioning ? 'Quitando…' : 'Quitar cierre' }}
      </Button>
    </div>
  </main>
</template>
