export const focusFirstError = (selector: string, errorMap?: Record<string, unknown[]>) => {
    if (!errorMap) {
        return;
    }
    const inputs = [...document.querySelectorAll(selector)] as HTMLInputElement[];
    let firstInput: HTMLInputElement | undefined;
    for (const input of inputs) {
        if (errorMap[input.name]) {
            firstInput = input;
            break;
        }
    }
    firstInput?.focus();
};
