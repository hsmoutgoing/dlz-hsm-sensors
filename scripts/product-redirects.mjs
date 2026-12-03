import ts from 'typescript';

// Keep legacyPath tied to its own record. A new model needn't invent an old URL.
export function productRedirects(family, text) {
  const source = ts.createSourceFile(`${family}.ts`, text, ts.ScriptTarget.Latest, true);
  const declarations = source.statements.filter(ts.isVariableStatement).flatMap(node => [...node.declarationList.declarations]);
  const list = declarations.find(node => node.name.getText(source) === `${family}Products`)?.initializer;
  if (!list || !ts.isArrayLiteralExpression(list)) throw Error(`Missing ${family}Products array`);
  function value(object, key) {
    const prop = object.properties.find(p => p.name && (ts.isIdentifier(p.name) || ts.isStringLiteral(p.name)) && p.name.text === key);
    if (!prop) return undefined;
    if (!ts.isPropertyAssignment(prop) || !ts.isStringLiteral(prop.initializer)) throw Error(`Expected a literal ${key} in ${family}`);
    return prop.initializer.text;
  }
  return list.elements.flatMap(object => {
    if (!ts.isObjectLiteralExpression(object)) throw Error(`Expected a product record in ${family}`);
    const slug = value(object, 'slug');
    if (!slug || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) throw Error(`Invalid slug in ${family}`);
    const oldPath = value(object, 'legacyPath');
    if (oldPath === undefined) return [];
    if (!/^\/(?!\/)/.test(oldPath)) throw Error(`Invalid legacyPath for ${slug}`);
    return [{source: oldPath, destination: `/products/${family}/${slug}`, permanent: true}];
  });
}
