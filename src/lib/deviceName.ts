/** Without the "Galaxy" that every Samsung has in front of its model, so that the model fits the bar. */
export const shortDeviceName = (name: string): string => name.replace(/^\s*(samsung\s+)?galaxy\s+(?=\S)/i, '');
