"use client";
import { useCallback, useState } from "react";
import { parseDate } from "@internationalized/date";
import {
  Button, Calendar, CalendarCell, CalendarGrid, DateInput, DatePicker, DateSegment,
  Dialog, FieldError, Group, Heading, Label, ListBox, ListBoxItem, Popover, Select, SelectValue,
} from "react-aria-components";
import { CalendarDays, Check, ChevronDown, ChevronLeft, ChevronRight } from "lucide-react";

// A popup inside a native modal must share its top layer to receive focus and pointer events.
function useModalContainer() {
  const [container, setContainer] = useState<HTMLDialogElement | undefined>();
  const ref = useCallback((node: HTMLDivElement | null) => {
    if (node) setContainer(node.closest("dialog") ?? undefined);
  }, []);
  return { ref, container };
}

export function Choice({ label, hideLabel, value, options, onChange }: {
  label: string; hideLabel?: boolean; value: string;
  options: [string, string][]; onChange: (value: string) => void;
}) {
  const { ref, container } = useModalContainer();
  return <Select ref={ref} className="cn-field" value={value} onChange={key => {
    if (key !== null) onChange(String(key));
  }}>
    <Label className={hideLabel ? "sr-only" : "cn-label"}>{label}</Label>
    <Button className="cn-select-trigger"><SelectValue /><ChevronDown size={16} /></Button>
    <Popover className="cn-popover cn-menu" maxHeight={308} offset={5} UNSTABLE_portalContainer={container}>
      <ListBox className="cn-options">
        {options.map(([id, title]) => <ListBoxItem key={id} id={id} textValue={title} className="cn-option">
          {({ isSelected }) => <>{title}{isSelected && <Check size={16} />}</>}
        </ListBoxItem>)}
      </ListBox>
    </Popover>
  </Select>;
}

function calendarDate(value?: string) {
  if (!value) return null;
  try { return parseDate(value); } catch { return null; }
}

export function DateField({ label, value, defaultValue, onChange, min, max, name, required }: {
  label: string; value?: string; defaultValue?: string; onChange?: (value: string) => void;
  min?: string; max?: string; name?: string; required?: boolean;
}) {
  const { ref, container } = useModalContainer();
  return <DatePicker ref={ref} className="cn-field" name={name} isRequired={required}
    value={value === undefined ? undefined : calendarDate(value)} defaultValue={calendarDate(defaultValue)}
    minValue={calendarDate(min) ?? undefined} maxValue={calendarDate(max) ?? undefined}
    onChange={day => onChange?.(day?.toString() ?? "")}>
    <Label className="cn-label">{label}</Label>
    <Group className="cn-date-group">
      <DateInput className="cn-segments">{segment => <DateSegment className="cn-segment" segment={segment} />}</DateInput>
      <Button className="cn-calendar-button"><CalendarDays size={18} /></Button>
    </Group>
    <FieldError className="cn-field-error" />
    <Popover className="cn-popover cn-calendar-popup" offset={5} UNSTABLE_portalContainer={container}>
      <Dialog className="cn-calendar-dialog">
        <Calendar aria-label={label}>
          <div className="cn-month">
            <Button slot="previous"><ChevronLeft size={18} /></Button>
            <Heading />
            <Button slot="next"><ChevronRight size={18} /></Button>
          </div>
          <CalendarGrid>{day => <CalendarCell date={day} className="cn-day" />}</CalendarGrid>
        </Calendar>
      </Dialog>
    </Popover>
  </DatePicker>;
}
