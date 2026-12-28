import React from "react";
import { Input } from "@/components/ui/Input";

export interface NumberInputProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "type"> {
  allowDecimal?: boolean;
}

export const NumberInput = React.forwardRef<HTMLInputElement, NumberInputProps>(
  ({ allowDecimal = true, ...props }, ref) => (
    <Input
      ref={ref}
      type="number"
      step={allowDecimal ? "0.01" : "1"}
      inputMode={allowDecimal ? "decimal" : "numeric"}
      {...props}
    />
  ),
);
NumberInput.displayName = "NumberInput";
