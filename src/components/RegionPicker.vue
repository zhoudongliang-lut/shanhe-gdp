<script setup lang="ts">
import { computed, ref, watch } from "vue";
import {
  PopoverRoot,
  PopoverTrigger,
  PopoverPortal,
  PopoverContent,
  ListboxRoot,
  ListboxFilter,
  ListboxContent,
  ListboxItem,
} from "reka-ui";
import { add, group, names, provs } from "../model";
import index from "../regions.generated.json";

const open = ref(false),
  query = ref("");
const full = computed(() => group.value.length >= 5);
watch(open, () => (query.value = ""));
const keys: Record<string, string[]> = index;
const ids = Object.keys(keys);
const term = computed(() =>
  query.value
    .toLowerCase()
    .replace(/[\s'·-]/g, "")
    .replace(/[省市]/g, "")
    .replaceAll("ü", "v"),
);
const matches = computed(() => {
  const q = term.value;
  if (!q) return provs;
  function rank(id: string) {
    const variants = [names[id], ...keys[id]];
    if (variants.includes(q)) return 0;
    if (variants.some((s) => s.startsWith(q))) return 1;
    if (variants.some((s) => s.includes(q))) return 2;
    if (id.length === 6) {
      const parent = id.slice(0, 2);
      if (
        [names[parent], ...keys[parent]].includes(q) ||
        variants.some((s, i) =>
          ([names[parent], ...keys[parent]][i] + s).startsWith(q),
        )
      )
        return 3;
    }
    return 4;
  }
  return ids
    .map((id) => ({ id, score: rank(id) }))
    .filter((x) => x.score < 4)
    .sort((a, b) => a.score - b.score)
    .map((x) => x.id);
});
function choose(id: unknown) {
  if (typeof id !== "string" || full.value || group.value.includes(id)) return;
  open.value = false;
  add(id);
}
</script>
<template>
  <PopoverRoot v-model:open="open">
    <PopoverTrigger id="add" :disabled="full"
      >{{ full ? "已选满 5 个" : "＋ 添加省市" }}
      <span aria-hidden="true">⌄</span></PopoverTrigger
    >
    <PopoverPortal>
      <PopoverContent
        class="picker"
        align="end"
        :side-offset="7"
        :collision-padding="12"
        aria-label="添加对比地区"
      >
        <ListboxRoot highlight-on-hover @update:model-value="choose">
          <div class="search">
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              aria-hidden="true"
            >
              <circle cx="10" cy="10" r="7" />
              <path d="m15 15 6 6" />
            </svg>
            <ListboxFilter
              v-model="query"
              auto-focus
              aria-label="搜索省市"
              placeholder="搜省市、拼音或首字母"
              autocomplete="off"
              :spellcheck="false"
            />
          </div>
          <div class="hint" aria-live="polite">
            {{
              term
                ? matches.length + " 个匹配地区"
                : "省级地区 · 输入省名可查看下辖城市"
            }}
          </div>
          <ListboxContent class="results" aria-label="可选省市">
            <ListboxItem
              v-for="id in matches"
              :key="id"
              :value="id"
              :disabled="group.includes(id)"
              class="result"
            >
              <span>{{ names[id] }}</span
              ><small>{{
                group.includes(id)
                  ? "已添加"
                  : id.length === 6
                    ? names[id.slice(0, 2)]
                    : "省级"
              }}</small>
            </ListboxItem>
            <div v-if="!matches.length" class="empty">
              没有找到该地区，试试「苏州」或「sz」
            </div>
          </ListboxContent>
        </ListboxRoot>
      </PopoverContent>
    </PopoverPortal>
  </PopoverRoot>
</template>
<style scoped>
#add span {
  margin-left: 6px;
}
#add:disabled {
  cursor: default;
  color: #637982;
}
#add[data-state="open"] {
  border-color: #147866;
  color: #086453;
}
:global(.picker) {
  width: min(316px, calc(100vw - 24px));
  padding: 8px;
  border: 1px solid #d2e1e2;
  border-radius: 13px;
  background: white;
  box-shadow: 0 10px 34px #17373f24;
  z-index: 1000;
  font-size: 14px;
}
.search {
  display: flex;
  align-items: center;
  gap: 9px;
  padding: 0 10px;
  color: #107460;
  background: #f7fbfa;
  border-radius: 8px;
  border: 1px solid #d4e3e1;
}
.search:focus-within {
  border-color: #147866;
}
.search input {
  width: 100%;
  min-width: 0;
  border: 0;
  background: transparent;
  outline: none;
  font: inherit;
  color: #14323b;
  height: 40px;
}
.hint,
.result small,
.empty {
  color: #637982;
  font-size: 12px;
}
.hint {
  padding: 10px 10px 5px;
}
.results {
  max-height: min(
    288px,
    40dvh,
    calc(var(--reka-popover-content-available-height) - 100px)
  );
  overflow-y: auto;
  overscroll-behavior: contain;
}
.result {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 9px 11px;
  cursor: pointer;
  border-radius: 7px;
  outline: none;
}
.result[data-highlighted] {
  background: #e2f4ee;
  color: #085e50;
}
.result[data-disabled] {
  color: #8d9fa3;
  cursor: default;
}
.empty {
  text-align: center;
  padding: 22px 0;
}
@media (max-width: 640px) {
  .search input {
    font-size: 16px;
  }
  .result {
    min-height: 44px;
  }
}
</style>
