package com.g96.base.enums;

public class EnumHelper<T> {

    private Class<T> enumType;

    public EnumHelper(Class<T> enumType) {
        this.enumType = enumType;
    }

    public T fromString(String value) {
        if (value == null) {
            return null;
        }
        for (T constant : enumType.getEnumConstants()) {
            if (constant.toString().equalsIgnoreCase(value)) {
                return constant;
            }
        }
        return null;
    }
}
