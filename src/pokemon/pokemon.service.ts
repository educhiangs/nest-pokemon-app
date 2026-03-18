import { BadRequestException, Injectable, InternalServerErrorException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { ConfigService } from '@nestjs/config';

import { isValidObjectId, Model } from 'mongoose';
import { Pokemon } from './entities/pokemon.entity';

import { CreatePokemonDto } from './dto/create-pokemon.dto';
import { UpdatePokemonDto } from './dto/update-pokemon.dto';
import { PaginationDto } from 'src/common/dto/pagination.dto';

@Injectable()
export class PokemonService {

  private defaultLimit: number;
  
  constructor(
  
    @InjectModel(Pokemon.name)
  
    private readonly pokemonModel: Model<Pokemon>,
  
    private readonly configService: ConfigService,
  
  ) {
    this.defaultLimit = configService.get<number>('defaultlimit')!;
    console.log({defaultLimit: configService.get<number>('defaultlimit')!});
    
    
  }
  async create(createPokemonDto: CreatePokemonDto) {
    createPokemonDto.name = createPokemonDto.name.toLowerCase();
    try {
      const pokemon = await this.pokemonModel.create(createPokemonDto);

      return pokemon;
    } catch (error) {
      if (error.code === 11000) {
        throw new BadRequestException(`Pokemon already exist in DB ${JSON.stringify(error.keyValue)}`);
      }
      console.log(error);
      throw new InternalServerErrorException(`Can create Pokemon - check server logs`)
    }
  }

  findAll(paginationDto:PaginationDto) {
    const {limit = this.defaultLimit, offset = 0} = paginationDto
    return this.pokemonModel.find()
    .limit(limit)
    .skip(offset)
    .sort({
      no: 1
    })
    .select('-__v')    
  }

  async findOne(term: string) {
    let pokemon: Pokemon | null = null;

  if (!isNaN(+term)) {
    pokemon = await this.pokemonModel.findOne({ no: +term }); // por que en este caso tengo que llamar a pokemonModel
  }

  //MoongoID
  if (!pokemon && isValidObjectId(term)) {
    pokemon = await this.pokemonModel.findById(term);
  }
  
  //Name
  if (!pokemon) {
    pokemon = await this.pokemonModel.findOne({name: term.toLowerCase().trim()})
  }

  if (!pokemon) {
    throw new BadRequestException(`Pokemon with id, name or no "${term}" not found`);
  }
  return pokemon;
  }

  async update(term: string, updatePokemonDto: UpdatePokemonDto) {
    const pokemon = await this.findOne(term); // pero en este caso !No
    if (updatePokemonDto.name) {
      updatePokemonDto.name = updatePokemonDto.name.toLocaleLowerCase();
    } 
    try {
      await pokemon.updateOne(updatePokemonDto, {new: true})
      
      return {...pokemon.toJSON(), ...updatePokemonDto };
    } catch (error) {
      this.handleErrorException(error);
    }
  }

  async remove(id: string) {
    // const pokemon = await this.findOne(id)
    // await pokemon.deleteOne()
    // return {id}
    // const result = this.pokemonModel.findByIdAndDelete(id);
    const {deletedCount} =  await this.pokemonModel.deleteOne({_id: id})
    if (deletedCount === 0) {
      throw new BadRequestException(`Pokemon with id "${id}" not found`)
    }
    return;
  }

  private handleErrorException(error:any) {
    if (error.code === 11000) {
        throw new BadRequestException(`The Pokemon already exist in DB ${JSON.stringify(error.keyValue)}`);
      }
      console.log(error);
      throw new InternalServerErrorException(`Can create Pokemon - check server logs`); 
  }
}
