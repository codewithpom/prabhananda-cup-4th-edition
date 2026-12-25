export function assertWritable(useDummyData: boolean): void {
  if (useDummyData) {
    throw new Error('Cannot save changes in demo mode. Connect Firebase to edit data.');
  }
}
