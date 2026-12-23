import { Controller, type Control, type FieldValues, type Path } from "react-hook-form";
import { Input } from "@/components/ui/Input";
import { mascaraCnpj } from "@/lib/mascaras";

type Props<T extends FieldValues> = { control: Control<T>; name: Path<T>; label: string; placeholder?: string };

export function CampoCnpj<T extends FieldValues>({ control, name, label, placeholder }: Props<T>) {
  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => (
        <Input
          label={label}
          placeholder={placeholder}
          autoComplete="off"
          name={field.name}
          ref={field.ref}
          value={field.value}
          onChange={(e) => field.onChange(mascaraCnpj(e.target.value))}
          onBlur={field.onBlur}
          erro={fieldState.error?.message}
        />
      )}
    />
  );
}
