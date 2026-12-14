import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { hapticSelection } from '../../utils/haptics';
import { useYello } from '../../context/YelloContext';
import { BoardItemType } from '../../types/yello';
import { Colors, Radius, Spacing, Typography } from '../../theme/tokens';
import { BoardCard } from '../../components/BoardCard';
import { SunflowerMark } from '../../components/Motifs';

type FilterOption = 'all' | BoardItemType;

const FILTERS: { id: FilterOption; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'doodle', label: 'Doodles' },
  { id: 'note', label: 'Notes' },
  { id: 'polaroid', label: 'Polaroids' },
  { id: 'voice', label: 'Voice' },
];

export default function ArchiveScreen() {
  const { items, pinItemToWidget, deleteItem } = useYello();
  const [filter, setFilter] = useState<FilterOption>('all');

  const filteredItems = useMemo(() => {
    if (filter === 'all') return items;
    return items.filter((item) => item.type === filter);
  }, [items, filter]);

  const handleFilter = (next: FilterOption) => {
    hapticSelection();
    setFilter(next);
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.title}>Archive</Text>
        <Text style={styles.subtitle}>Every doodle, polaroid, and note saved for you two.</Text>
      </View>

      <View style={styles.filterContainer}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterRow}
          style={styles.filterScroll}
        >
          {FILTERS.map((f) => {
            const active = filter === f.id;
            return (
              <Pressable
                key={f.id}
                onPress={() => handleFilter(f.id)}
                style={[styles.chip, active && styles.chipActive]}
              >
                <Text style={[styles.chipText, active && styles.chipTextActive]}>{f.label}</Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      <ScrollView
        style={styles.listScroll}
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
      >
        {filteredItems.length === 0 ? (
          <View style={styles.emptyBox}>
            <SunflowerMark size={36} />
            <Text style={styles.emptyTitle}>Nothing in this collection yet</Text>
            <Text style={styles.emptySub}>
              Moments you send from the Board will automatically be archived here.
            </Text>
          </View>
        ) : (
          filteredItems.map((item) => (
            <BoardCard
              key={item.id}
              item={item}
              onPinToWidget={pinItemToWidget}
              onDelete={deleteItem}
              compact
            />
          ))
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  header: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.sm,
    gap: 2,
  },
  title: {
    ...Typography.screenTitle,
  },
  subtitle: {
    fontSize: 13,
    color: Colors.inkSecondary,
  },
  filterContainer: {
    flexShrink: 0,
    paddingVertical: 6,
    marginBottom: Spacing.xs,
  },
  filterScroll: {
    flexGrow: 0,
    flexShrink: 0,
  },
  filterRow: {
    paddingHorizontal: Spacing.lg,
    alignItems: 'center',
    gap: Spacing.sm,
  },
  listScroll: {
    flex: 1,
  },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: Radius.pill,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  chipActive: {
    backgroundColor: Colors.ink,
    borderColor: Colors.ink,
  },
  chipText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.inkSecondary,
  },
  chipTextActive: {
    color: Colors.surface,
  },
  list: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.xs,
    paddingBottom: 110,
    gap: Spacing.md,
  },
  emptyBox: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.xl,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.xxl,
    alignItems: 'center',
    gap: Spacing.sm,
    marginTop: Spacing.md,
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: Colors.ink,
    marginTop: 4,
  },
  emptySub: {
    fontSize: 13,
    color: Colors.inkSecondary,
    textAlign: 'center',
    lineHeight: 20,
  },
});
