import React, { useState } from 'react';
import { Recipe, StockItem, RecipeIngredient } from '../types';
import { generateId } from '../utils';
import { 
  RiSearchLine, RiRestaurant2Line, RiGobletLine, RiCupLine, RiInformationLine, RiCloseLine, RiAddLine, RiDeleteBinLine, RiEdit2Line, 
  RiErrorWarningLine, RiSparklingLine, RiCheckLine, RiImageLine, RiRestaurantLine,
  RiArrowRightUpLine
} from '@remixicon/react';

interface RecipesViewProps {
  recipes: Recipe[];
  stockItems?: StockItem[];
  onSave: (item: Recipe) => void;
  onDelete?: (id: string) => void;
}

const ALLERGEN_OPTIONS = [
  'Gluten', 'Dairy', 'Eggs', 'Nuts', 'Peanuts', 
  'Shellfish', 'Fish', 'Soy', 'Sesame', 'Sulfites', 'Mustard', 'Celery'
];

const RecipesView: React.FC<RecipesViewProps> = ({ recipes, stockItems = [], onSave, onDelete }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [selectedRecipe, setSelectedRecipe] = useState<Recipe | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingRecipe, setEditingRecipe] = useState<Recipe | null>(null);

  // Form State
  const [formData, setFormData] = useState<Partial<Recipe>>({
    name: '',
    category: 'Cocktail',
    ingredients: [],
    recipeIngredients: [],
    method: '',
    allergens: [],
    glassware: '',
    garnish: '',
    image: '',
    cost: 0,
    sellPrice: 0,
    targetGpPercent: 70
  });
  const [ingredientInput, setIngredientInput] = useState('');
  const [selectedStockId, setSelectedStockId] = useState('');
  const [stockMeasure, setStockMeasure] = useState<number>(30);
  const [stockMeasureUnit, setStockMeasureUnit] = useState<'ml' | 'grams' | 'items'>('ml');

  const openCreateModal = () => {
    setEditingRecipe(null);
    setFormData({
      name: '',
      category: 'Cocktail',
      ingredients: [],
      recipeIngredients: [],
      method: '',
      allergens: [],
      glassware: '',
      garnish: '',
      image: '',
      cost: 0,
      sellPrice: 0,
      targetGpPercent: 70
    });
    setIngredientInput('');
    setSelectedStockId('');
    setIsModalOpen(true);
  };

  const openEditModal = (recipe: Recipe) => {
    setEditingRecipe(recipe);
    setFormData({
      ...recipe,
      recipeIngredients: recipe.recipeIngredients || [],
      cost: recipe.cost || 0,
      sellPrice: recipe.sellPrice || 0,
      targetGpPercent: recipe.targetGpPercent || 70,
      allergens: recipe.allergens || []
    });
    setIngredientInput('');
    setSelectedStockId('');
    setIsModalOpen(true);
  };

  const handleAddStockIngredient = () => {
    if (!selectedStockId) return;
    const stock = stockItems.find(s => s.id === selectedStockId);
    if (!stock) return;

    const baseMeasure = stockMeasureUnit === 'ml' 
      ? (stock.volumeMl || 1000) 
      : (stock.weightGrams || 1000);
    const wholesaleCost = stock.cost || stock.price || 0;
    const portionCost = parseFloat(((stockMeasure / baseMeasure) * wholesaleCost).toFixed(2));

    const newIng: RecipeIngredient = {
      stockItemId: stock.id,
      stockName: stock.name,
      quantity: stockMeasure,
      unit: stockMeasureUnit,
      cost: portionCost
    };

    const currentIngs = formData.recipeIngredients || [];
    const updated = [...currentIngs, newIng];
    const totalCost = updated.reduce((sum, item) => sum + (item.cost || 0), 0);
    const textDesc = `${stockMeasure}${stockMeasureUnit} ${stock.name} ($${portionCost.toFixed(2)})`;

    setFormData({
      ...formData,
      recipeIngredients: updated,
      cost: parseFloat(totalCost.toFixed(2)),
      ingredients: [...(formData.ingredients || []), textDesc]
    });
    setSelectedStockId('');
  };

  const handleRemoveStockIngredient = (idx: number) => {
    const updated = [...(formData.recipeIngredients || [])];
    updated.splice(idx, 1);
    const totalCost = updated.reduce((sum, item) => sum + (item.cost || 0), 0);
    setFormData({
      ...formData,
      recipeIngredients: updated,
      cost: parseFloat(totalCost.toFixed(2))
    });
  };

  const handleAddIngredient = () => {
    if (!ingredientInput.trim()) return;
    setFormData({
      ...formData,
      ingredients: [...(formData.ingredients || []), ingredientInput.trim()]
    });
    setIngredientInput('');
  };

  const handleRemoveIngredient = (idx: number) => {
    const updated = [...(formData.ingredients || [])];
    updated.splice(idx, 1);
    setFormData({ ...formData, ingredients: updated });
  };

  const toggleAllergen = (allergen: string) => {
    const current = formData.allergens || [];
    if (current.includes(allergen)) {
      setFormData({ ...formData, allergens: current.filter(a => a !== allergen) });
    } else {
      setFormData({ ...formData, allergens: [...current, allergen] });
    }
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name?.trim() || !formData.method?.trim()) return;

    const dishCost = formData.cost || (formData.recipeIngredients || []).reduce((sum, i) => sum + (i.cost || 0), 0);
    const sellPrice = formData.sellPrice || 0;
    const targetGp = formData.targetGpPercent || 70;
    const actualGp = (sellPrice > 0 && dishCost > 0) 
      ? parseFloat(((((sellPrice / 1.15) - dishCost) / (sellPrice / 1.15)) * 100).toFixed(1))
      : undefined;

    const finalRecipe: Recipe = {
      id: editingRecipe?.id || `rec-${generateId()}`,
      name: formData.name.trim(),
      category: formData.category || 'Cocktail',
      ingredients: formData.ingredients && formData.ingredients.length > 0 ? formData.ingredients : ['Standard prep specs'],
      recipeIngredients: formData.recipeIngredients || [],
      method: formData.method.trim(),
      allergens: formData.allergens || [],
      glassware: formData.glassware?.trim() || undefined,
      garnish: formData.garnish?.trim() || undefined,
      image: formData.image?.trim() || undefined,
      cost: dishCost,
      sellPrice: sellPrice > 0 ? sellPrice : undefined,
      targetGpPercent: targetGp,
      actualGpPercent: actualGp
    };

    onSave(finalRecipe);
    setIsModalOpen(false);
  };

  const filtered = recipes.filter(r => {
    const matchesSearch = 
      r.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
      r.ingredients.some(i => i.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (r.glassware && r.glassware.toLowerCase().includes(searchTerm.toLowerCase()));
    const matchesCategory = categoryFilter === 'All' || r.category === categoryFilter;
    return matchesSearch && matchesCategory;
  });

  const getIcon = (cat: string) => {
    switch (cat) {
      case 'Cocktail': return <RiGobletLine className="w-5 h-5" />;
      case 'Food': return <RiRestaurant2Line className="w-5 h-5" />;
      case 'Coffee': return <RiCupLine className="w-5 h-5" />;
      case 'Prep': return <RiRestaurantLine className="w-5 h-5" />;
      default: return <RiInformationLine className="w-5 h-5" />;
    }
  };

  const getCategoryColor = (cat: string) => {
    switch (cat) {
      case 'Cocktail': return 'text-pink-500 bg-pink-50 dark:bg-pink-950/40 border-pink-200 dark:border-pink-800';
      case 'Food': return 'text-amber-500 bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-800';
      case 'Coffee': return 'text-amber-700 bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-800';
      case 'Prep': return 'text-blue-500 bg-blue-50 dark:bg-blue-950/40 border-blue-200 dark:border-blue-800';
      default: return 'text-indigo-500 bg-indigo-50 dark:bg-indigo-950/40 border-indigo-200 dark:border-indigo-800';
    }
  };

  return (
    <div className="flex h-full flex-col p-6 space-y-6 bg-background text-foreground overflow-y-auto relative custom-scrollbar">
      <div className="absolute top-0 right-0 w-96 h-96 bg-primary/10 blur-[100px] rounded-full mix-blend-screen z-0 pointer-events-none"></div>
      <div className="absolute bottom-0 left-0 w-96 h-96 bg-emerald-500/10 blur-[100px] rounded-full mix-blend-screen z-0 pointer-events-none"></div>
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
        <div>
          <div className="flex items-center space-x-3">
            <h2 className="text-2xl font-bold text-foreground flex items-center">
              <RiRestaurant2Line className="w-7 h-7 mr-3 text-primary" />
              Standard Recipe & Beverage Specs
            </h2>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-primary/15 text-primary">
              {recipes.length} Verified Specs
            </span>
          </div>
          <p className="text-sm text-muted-foreground mt-1">
            Standard operating procedures, cocktail builds, allergen matrices, and kitchen prep specs.
          </p>
        </div>

        <button
          onClick={openCreateModal}
          className="bg-primary text-primary-foreground px-4 py-2 rounded-xl text-sm font-bold hover:bg-primary/90 transition-colors flex items-center space-x-2 shadow-lg"
        >
          <RiAddLine className="w-4 h-4" />
          <span>New Recipe Spec</span>
        </button>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col md:flex-row items-center justify-between gap-4 mb-8">
        <div className="flex flex-wrap items-center gap-2">
          {[
            { id: 'All', label: 'All Specs', icon: RiSparklingLine },
            { id: 'Cocktail', label: 'Cocktails', icon: RiGobletLine },
            { id: 'Food', label: 'Kitchen Dishes', icon: RiRestaurant2Line },
            { id: 'Coffee', label: 'Coffee & Hot', icon: RiCupLine },
            { id: 'Prep', label: 'Batches & Prep', icon: RiRestaurantLine }
          ].map(tab => {
            const Icon = tab.icon;
            const active = categoryFilter === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setCategoryFilter(tab.id)}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center space-x-2 ${
                  active
                    ? 'bg-primary text-primary-foreground shadow-md'
                    : 'bg-card backdrop-blur-xl border border-border text-muted-foreground hover:bg-muted transition-colors'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        <div className="relative w-full md:w-80">
          <RiSearchLine className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <input
            type="text"
            placeholder="Search recipes, ingredients, allergens..."
            className="w-full pl-10 pr-4 py-2 text-sm bg-card backdrop-blur-xl border border-border rounded-xl outline-none focus:ring-2 focus:ring-primary text-foreground shadow-sm"
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
          />
        </div>
      </div>

      {/* Grid of Recipes */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        {filtered.map(recipe => (
          <div
            key={recipe.id}
            onClick={() => setSelectedRecipe(recipe)}
            className="group bg-card text-card-foreground backdrop-blur-xl border border-border rounded-2xl overflow-hidden shadow-sm hover:shadow-xl cursor-pointer transition-all duration-200 flex flex-col justify-between"
          >
            <div>
              <div className="h-44 bg-muted relative overflow-hidden">
                {recipe.image ? (
                  <img
                    src={recipe.image}
                    alt={recipe.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center text-muted-foreground">
                    <div className="p-3 bg-card rounded-full mb-2">
                      {getIcon(recipe.category)}
                    </div>
                    <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{recipe.category}</span>
                  </div>
                )}
                <div className="absolute top-3 right-3 bg-card/90 p-2 rounded-xl shadow-md text-foreground backdrop-blur-sm border border-border">
                  {getIcon(recipe.category)}
                </div>
                <div className="absolute bottom-2 left-2">
                  <span className={`px-2.5 py-0.5 rounded-lg text-[10px] font-black uppercase tracking-wider border ${getCategoryColor(recipe.category)}`}>
                    {recipe.category}
                  </span>
                </div>
              </div>

              <div className="p-5">
                <h3 className="font-bold text-base text-foreground mb-2 group-hover:text-primary transition-colors">
                  {recipe.name}
                </h3>

                <div className="flex flex-wrap gap-1.5 mb-3">
                  {recipe.glassware && (
                    <span className="px-2 py-0.5 bg-blue-500/15 text-blue-400 border border-blue-500/30 text-[10px] font-bold uppercase rounded-md">
                      {recipe.glassware}
                    </span>
                  )}
                  {recipe.allergens?.map(a => (
                    <span
                      key={a}
                      className="px-2 py-0.5 bg-red-500/15 text-red-400 border border-red-500/30 text-[10px] font-bold uppercase rounded-md"
                    >
                      {a}
                    </span>
                  ))}
                </div>

                <div className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">
                  {recipe.ingredients.slice(0, 3).join(', ')}
                  {recipe.ingredients.length > 3 ? ` + ${recipe.ingredients.length - 3} more` : ''}
                </div>

                <div className="flex items-center justify-between text-xs mt-3 pt-2 border-t border-border">
                  <span className="font-semibold text-emerald-400">
                    Cost: ${recipe.cost ? recipe.cost.toFixed(2) : '0.00'}
                  </span>
                  {recipe.sellPrice && recipe.sellPrice > 0 ? (
                    <span className="font-semibold text-blue-400">
                      Sell: ${recipe.sellPrice.toFixed(2)} ({recipe.cost ? ((((recipe.sellPrice / 1.15) - recipe.cost) / (recipe.sellPrice / 1.15)) * 100).toFixed(0) : 0}% GP)
                    </span>
                  ) : (
                    <span className="text-muted-foreground text-[11px]">Uncosted</span>
                  )}
                </div>
              </div>
            </div>

            <div className="px-5 py-3 bg-muted/40 border-t border-border flex items-center justify-between text-xs text-muted-foreground">
              <span>{recipe.ingredients.length} Ingredients</span>
              <span className="font-bold text-primary group-hover:underline">View Spec &rarr;</span>
            </div>
          </div>
        ))}

        {filtered.length === 0 && (
          <div className="col-span-full p-12 text-center bg-card backdrop-blur-xl rounded-2xl border border-dashed border-border">
            <RiRestaurant2Line className="w-12 h-12 mx-auto text-muted-foreground mb-3 opacity-60" />
            <h4 className="font-bold text-foreground">No Recipes Matching Criteria</h4>
            <p className="text-xs text-muted-foreground mt-1">Create a new recipe specification to populate this category.</p>
          </div>
        )}
      </div>

      {/* Recipe Detail Modal */}
      {selectedRecipe && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="bg-card text-card-foreground backdrop-blur-xl border border-border rounded-3xl w-full max-w-2xl max-h-[90vh] overflow-hidden flex flex-col shadow-2xl animate-in zoom-in-95">
            <div className="relative h-56 flex-shrink-0 bg-muted">
              {selectedRecipe.image ? (
                <img src={selectedRecipe.image} className="w-full h-full object-cover" alt={selectedRecipe.name} />
              ) : (
                <div className="w-full h-full flex items-center justify-center bg-primary/15">
                  {getIcon(selectedRecipe.category)}
                </div>
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/40 to-transparent"></div>

              <button
                onClick={() => setSelectedRecipe(null)}
                className="absolute top-4 right-4 p-2 bg-black/50 hover:bg-black/80 text-white rounded-full backdrop-blur-md transition-colors"
              >
                <RiCloseLine className="w-5 h-5" />
              </button>

              <div className="absolute bottom-6 left-6 text-white pr-6">
                <div className="flex items-center space-x-2 mb-1.5 opacity-90">
                  <span className={`px-2.5 py-0.5 rounded-lg text-xs font-black uppercase tracking-wider ${getCategoryColor(selectedRecipe.category)}`}>
                    {selectedRecipe.category}
                  </span>
                  {selectedRecipe.glassware && (
                    <span className="text-xs bg-white/20 px-2 py-0.5 rounded-md backdrop-blur-sm">
                      Serve in: {selectedRecipe.glassware}
                    </span>
                  )}
                </div>
                <h2 className="text-3xl font-black">{selectedRecipe.name}</h2>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-8 custom-scrollbar">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div>
                  <h4 className="text-xs font-black uppercase text-muted-foreground tracking-wider mb-3">
                    Ingredients Specification ({selectedRecipe.ingredients.length})
                  </h4>
                  <ul className="space-y-2.5">
                    {selectedRecipe.ingredients.map((ing, i) => (
                      <li
                        key={i}
                        className="flex items-center text-sm font-medium text-foreground border-b border-border pb-2"
                      >
                        <span className="w-2 h-2 rounded-full bg-primary mr-3 flex-shrink-0"></span>
                        {ing}
                      </li>
                    ))}
                  </ul>

                  {selectedRecipe.garnish && (
                    <div className="mt-6 p-4 bg-amber-500/10 border border-amber-500/30 rounded-2xl">
                      <span className="text-[10px] font-black text-amber-400 uppercase tracking-wider block mb-1">
                        Garnish & Finish
                      </span>
                      <span className="text-sm text-foreground font-semibold">{selectedRecipe.garnish}</span>
                    </div>
                  )}
                </div>

                <div>
                  <h4 className="text-xs font-black uppercase text-muted-foreground tracking-wider mb-3">
                    Standard Preparation Method
                  </h4>
                  <p className="text-sm text-foreground leading-relaxed whitespace-pre-wrap bg-muted/50 p-4 rounded-2xl border border-border">
                    {selectedRecipe.method}
                  </p>

                  {selectedRecipe.allergens && selectedRecipe.allergens.length > 0 && (
                    <div className="mt-6 p-4 bg-red-500/10 border border-red-500/30 rounded-2xl">
                      <div className="flex items-center text-xs font-black text-red-400 uppercase tracking-wider mb-2">
                        <RiErrorWarningLine className="w-4 h-4 mr-1.5" />
                        Allergen Matrix Flagged
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {selectedRecipe.allergens.map(a => (
                          <span
                            key={a}
                            className="px-2 py-0.5 bg-card rounded-md border border-red-500/30 text-xs font-bold text-red-400 shadow-sm"
                          >
                            {a}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="p-4 bg-muted/40 border-t border-border flex justify-between items-center">
              {onDelete && (
                <button
                  onClick={() => {
                    if (confirm(`Delete spec for "${selectedRecipe.name}"?`)) {
                      onDelete(selectedRecipe.id);
                      setSelectedRecipe(null);
                    }
                  }}
                  className="text-xs font-bold text-red-500 hover:text-red-400 flex items-center px-3 py-2 rounded-xl hover:bg-red-500/10 transition-colors"
                >
                  <RiDeleteBinLine className="w-4 h-4 mr-1.5" /> Delete Spec
                </button>
              )}
              <div className="flex space-x-3 ml-auto">
                <button
                  onClick={() => openEditModal(selectedRecipe)}
                  className="px-4 py-2 bg-primary hover:bg-primary/90 text-primary-foreground font-bold text-xs rounded-xl transition-colors shadow-md flex items-center"
                >
                  <RiEdit2Line className="w-4 h-4 mr-1.5" /> Edit Spec
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Create / Edit Recipe Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="bg-card text-card-foreground backdrop-blur-xl border border-border rounded-3xl w-full max-w-2xl max-h-[90vh] overflow-hidden flex flex-col shadow-2xl animate-in zoom-in-95">
            <div className="p-6 border-b border-border flex justify-between items-center">
              <h3 className="font-bold text-lg text-foreground flex items-center">
                <RiRestaurant2Line className="w-5 h-5 mr-2 text-primary" />
                {editingRecipe ? 'Edit Recipe Specification' : 'Add New Recipe Specification'}
              </h3>
              <button onClick={() => setIsModalOpen(false)} className="text-muted-foreground hover:text-foreground">
                <RiCloseLine className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleFormSubmit} className="flex-1 overflow-y-auto p-6 space-y-5 custom-scrollbar">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-black uppercase tracking-wider text-muted-foreground mb-1">
                    Recipe / Spec Name *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Espresso Martini, Crispy Pork Belly..."
                    value={formData.name || ''}
                    onChange={e => setFormData({ ...formData, name: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-background text-foreground border border-border rounded-xl text-sm font-semibold outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>

                <div>
                  <label className="block text-xs font-black uppercase tracking-wider text-muted-foreground mb-1">
                    Category *
                  </label>
                  <select
                    value={formData.category}
                    onChange={e => setFormData({ ...formData, category: e.target.value as any })}
                    className="w-full px-3.5 py-2.5 bg-background text-foreground border border-border rounded-xl text-sm font-semibold outline-none focus:ring-2 focus:ring-primary"
                  >
                    <option value="Cocktail">Cocktail</option>
                    <option value="Food">Food / Dish</option>
                    <option value="Coffee">Coffee / Barista</option>
                    <option value="Prep">Batch / Prep Item</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-black uppercase tracking-wider text-muted-foreground mb-1">
                    Glassware / Plate / Vessel
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Coupe Glass, 10-inch Coupe Plate, Highball..."
                    value={formData.glassware || ''}
                    onChange={e => setFormData({ ...formData, glassware: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-background text-foreground border border-border rounded-xl text-sm font-semibold outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>

                <div>
                  <label className="block text-xs font-black uppercase tracking-wider text-muted-foreground mb-1">
                    Garnish / Presentation
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. 3 Coffee beans, Dehydrated Orange Wheel..."
                    value={formData.garnish || ''}
                    onChange={e => setFormData({ ...formData, garnish: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-background text-foreground border border-border rounded-xl text-sm font-semibold outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>
              </div>

              {/* Stock Inventory Costing & Portion Linking */}
              <div className="p-4 bg-muted/40 rounded-2xl border border-border space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black uppercase tracking-wider text-emerald-400 flex items-center">
                    <RiArrowRightUpLine className="w-4 h-4 mr-1.5" /> Stock Item Portion Costing (LoadedHub Integration)
                  </span>
                  <span className="text-xs font-bold text-foreground">
                    Calculated Dish Cost: <span className="text-emerald-400 font-black text-sm">${(formData.cost || 0).toFixed(2)}</span>
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-4 gap-2">
                  <div className="md:col-span-2">
                    <select
                      value={selectedStockId}
                      onChange={e => setSelectedStockId(e.target.value)}
                      className="w-full px-3 py-2 bg-background text-foreground border border-border rounded-xl text-xs outline-none focus:ring-2 focus:ring-emerald-500"
                    >
                      <option value="">Select Inventory Stock Item...</option>
                      {stockItems.map(s => (
                        <option key={s.id} value={s.id}>
                          {s.name} ({s.volumeMl ? `${s.volumeMl}ml` : s.weightGrams ? `${s.weightGrams}g` : s.unit}) - Cost: ${((s.cost || s.price || 0)).toFixed(2)}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <input
                      type="number"
                      min="1"
                      placeholder="Measure (e.g. 30)"
                      value={stockMeasure}
                      onChange={e => setStockMeasure(parseFloat(e.target.value) || 0)}
                      className="w-full px-3 py-2 bg-background text-foreground border border-border rounded-xl text-xs outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>
                  <div className="flex gap-2">
                    <select
                      value={stockMeasureUnit}
                      onChange={e => setStockMeasureUnit(e.target.value as any)}
                      className="w-20 px-2 py-2 bg-background text-foreground border border-border rounded-xl text-xs outline-none focus:ring-2 focus:ring-emerald-500"
                    >
                      <option value="ml">ml</option>
                      <option value="grams">g</option>
                      <option value="items">pcs</option>
                    </select>
                    <button
                      type="button"
                      disabled={!selectedStockId}
                      onClick={handleAddStockIngredient}
                      className="flex-1 px-3 py-2 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white rounded-xl text-xs font-bold transition-colors"
                    >
                      Add
                    </button>
                  </div>
                </div>

                {/* Pricing & GP% Target Matrix */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-3 border-t border-border">
                  <div>
                    <label className="block text-[11px] font-bold text-muted-foreground mb-1">Target GP %</label>
                    <div className="flex items-center space-x-2">
                      <input
                        type="number"
                        min="1"
                        max="99"
                        value={formData.targetGpPercent || 70}
                        onChange={e => setFormData({ ...formData, targetGpPercent: parseFloat(e.target.value) || 70 })}
                        className="w-full px-3 py-2 bg-background text-foreground border border-border rounded-xl text-xs outline-none"
                      />
                      <span className="text-xs text-muted-foreground">%</span>
                    </div>
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-muted-foreground mb-1">Recommended Sell (Incl GST)</label>
                    <div className="text-sm font-black text-primary py-2">
                      ${(formData.cost && formData.cost > 0 ? (formData.cost / (1 - (formData.targetGpPercent || 70) / 100)) * 1.15 : 0).toFixed(2)}
                    </div>
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-muted-foreground mb-1">Actual Sell Price ($)</label>
                    <input
                      type="number"
                      step="0.10"
                      placeholder="Retail Price"
                      value={formData.sellPrice || ''}
                      onChange={e => setFormData({ ...formData, sellPrice: parseFloat(e.target.value) || 0 })}
                      className="w-full px-3 py-2 bg-background text-foreground border border-border rounded-xl text-xs outline-none focus:ring-2 focus:ring-primary"
                    />
                  </div>
                </div>
              </div>

              {/* Ingredients Builder */}
              <div>
                <label className="block text-xs font-black uppercase tracking-wider text-muted-foreground mb-1">
                  Ingredients Build List
                </label>
                <div className="flex gap-2 mb-2">
                  <input
                    type="text"
                    placeholder="e.g. 45ml Vodka, 30ml Kahlua, 30ml Fresh Espresso..."
                    value={ingredientInput}
                    onChange={e => setIngredientInput(e.target.value)}
                    onKeyDown={e => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddIngredient();
                      }
                    }}
                    className="flex-1 px-3.5 py-2 bg-background text-foreground border border-border rounded-xl text-sm outline-none focus:ring-2 focus:ring-primary"
                  />
                  <button
                    type="button"
                    onClick={handleAddIngredient}
                    className="px-4 py-2 bg-muted hover:bg-muted/80 text-foreground border border-border rounded-xl text-xs font-bold"
                  >
                    Add Line
                  </button>
                </div>

                <div className="flex flex-wrap gap-1.5 max-h-32 overflow-y-auto p-2 bg-muted/30 text-foreground rounded-xl border border-border">
                  {(formData.ingredients || []).map((ing, idx) => (
                    <span
                      key={idx}
                      className="inline-flex items-center px-2.5 py-1 bg-card border border-border rounded-lg text-xs font-medium text-foreground shadow-sm"
                    >
                      {ing}
                      <button
                        type="button"
                        onClick={() => handleRemoveIngredient(idx)}
                        className="ml-1.5 text-muted-foreground hover:text-red-500"
                      >
                        <RiCloseLine className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                  {(!formData.ingredients || formData.ingredients.length === 0) && (
                    <span className="text-xs text-muted-foreground italic">No ingredients added yet.</span>
                  )}
                </div>
              </div>

              {/* Method */}
              <div>
                <label className="block text-xs font-black uppercase tracking-wider text-muted-foreground mb-1">
                  Method & Instructions *
                </label>
                <textarea
                  rows={4}
                  required
                  placeholder="Step-by-step prep or build instructions..."
                  value={formData.method || ''}
                  onChange={e => setFormData({ ...formData, method: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-background text-foreground border border-border rounded-xl text-sm outline-none focus:ring-2 focus:ring-primary"
                />
              </div>

              {/* Allergens Selector */}
              <div>
                <label className="block text-xs font-black uppercase tracking-wider text-muted-foreground mb-2">
                  Allergen Warnings
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {ALLERGEN_OPTIONS.map(allergen => {
                    const isSelected = (formData.allergens || []).includes(allergen);
                    return (
                      <button
                        key={allergen}
                        type="button"
                        onClick={() => toggleAllergen(allergen)}
                        className={`px-2.5 py-1 rounded-lg text-xs font-bold border transition-colors flex items-center space-x-1 ${
                          isSelected
                            ? 'bg-red-600 text-white border-red-600 shadow-sm'
                            : 'bg-background text-muted-foreground border-border hover:bg-muted'
                        }`}
                      >
                        {isSelected && <RiCheckLine className="w-3 h-3 mr-0.5" />}
                        <span>{allergen}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Image URL */}
              <div>
                <label className="block text-xs font-black uppercase tracking-wider text-muted-foreground mb-1">
                  Image URL (Optional)
                </label>
                <div className="relative">
                  <RiImageLine className="w-4 h-4 text-muted-foreground absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="url"
                    placeholder="https://images.unsplash.com/..."
                    value={formData.image || ''}
                    onChange={e => setFormData({ ...formData, image: e.target.value })}
                    className="w-full pl-10 pr-4 py-2 bg-background text-foreground border border-border rounded-xl text-sm outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>
              </div>

              <div className="flex justify-end space-x-3 pt-4 border-t border-border">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 text-sm font-medium text-muted-foreground hover:bg-muted transition-colors rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-6 py-2 bg-primary hover:bg-primary/90 text-primary-foreground font-bold text-sm rounded-xl transition-colors shadow-md"
                >
                  Save Specification
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default RecipesView;
