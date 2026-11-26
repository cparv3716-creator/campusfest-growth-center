export function nextDevArguments(args) {
  const result = [];
  for (let index = 0; index < args.length; index++) {
    const argument = args[index];
    if (argument === '--strictPort' || argument.startsWith('--strictPort=')) {
      if (argument === '--strictPort' && ['true', 'false'].includes(args[index + 1])) index++;
      continue;
    }
    if (argument === '--host') result.push('--hostname');
    else if (argument.startsWith('--host=')) result.push(argument.replace('--host=', '--hostname='));
    else result.push(argument);
  }
  return result;
}
