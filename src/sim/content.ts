/** Importing this file loads every content plug-in. The order is the order in which hooks run. */
import './content/foods.ts';
import './content/names.ts';
import './content/hosts.ts';
import './content/body.ts';
import './content/visitors.ts';
import './content/kitchen.ts';
import './content/valley.ts';
import './content/table.ts';
import './content/recipes.ts';
import './content/tricks.ts';
import './content/shows.ts';
import { installHush } from './content/kit.ts';

installHush();
